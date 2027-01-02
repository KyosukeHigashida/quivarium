# 自律制作ループの計測（試行）
既存 math-cycle の改善回数・期限・品質判定・公開停止点を変更しない。計測は品質基準を省くためではなく、同品質に達するまでの律速工程を特定するために行う。

## 計測方法
Node.js のみ。サイクルごとに別のローカル JSONL（同一ファイルシステム・時計）を使用。開始と各工程の切替を実行する。生の会話や実行コマンド、秘密は記録しない。ホスト壁時計でありCPU・推論単体時間ではない。イベント書き込みはディレクトリロックで直列化し、切替を同時刻で記録する。クラッシュでロックが残ったときは、全記録者の停止を確認後ロックを除去し、未完了の区間を abandon する。跨端末の時計同期は別途必要。

```sh
T=scripts/cycle-timing.mjs
LOG=/tmp/quivarium-cycle-example.jsonl # 新規パス、再開時は同じパス
SPAN=$(node "$T" start "$LOG" cycle-001 example)
SPAN=$(node "$T" switch "$LOG" "$SPAN" active build 0)
node "$T" run "$LOG" verify 0 -- node --test tests/quality-review.test.mjs
SPAN=$(node "$T" switch "$LOG" "$SPAN" active review 0)
SPAN=$(node "$T" switch "$LOG" "$SPAN" active revise 1)
SPAN=$(node "$T" switch "$LOG" "$SPAN" active verify 1)
SPAN=$(node "$T" switch "$LOG" "$SPAN" author-wait)
SPAN=$(node "$T" switch "$LOG" "$SPAN" active handoff 1)
node "$T" finish "$LOG" held "$SPAN"
node "$T" report "$LOG"
node "$T" apply "$LOG" original-review.json measured-review.json
node "$T" compare "$LOG" /tmp/other-cycle.jsonl
```

上は形式例。工程切替は実際に状態が変わった時点で実行する。run はコマンドの開始・終了・非ゼロ終了時も自動記録する。親の実作業区間と重複しても総時間は区間和集合となる。複数担当の工程別計測は追加の begin active review 0 と end ID で単一コーディネータが実態に合わせて記録。switch で親を待機状態にし、別担当の active 区間が続く間は active を優先する。独立担当の手元時間は実際の開始・終了を確認しない限り推測しない。

- active: 企画・制作・審査・修正・検証・引継ぎ・知識整理・調整。制作に必要な検査処理も含む。
- author-wait: 著者待ち、other-paused: その他の停止・外部待機。active > author-wait > other-paused の優先順。未記録やクラッシュ区間は unknown。終了時刻不明の span は abandon ID で区間全体を未確認にする。
- report: ループの経過、各状態のミリ秒、工程別・改善回別の区間和集合、未完了区間、終了結果。工程間は同時作業があり得るので足し算しない。途中は終了済み span の確定分のみ。metrics は全区間が確認されループが完了した場合だけ分単位に四捨五入し、それ以外は null。ミリ秒を正本とする。
- apply は新しい JSON に計測値を反映し、既存の非null値に矛盾があれば拒否する。quality-review checker と併用。進行中は report をチェックポイントに使う。私的な情報がない確認済み記録だけを作業ブランチへ共有する。
- compare は計測完了したループのみ作品・終了結果別にまとめ、中央値・個別工程時間を出す。異なる改修の規模・品質・数学的難易度は比較可能とみなさない。ready/held/cancelled を混ぜない。指標改善は品質合格、初稿欠陥、手戻り回数とセットで評価する。

## 運用条件
AIコーディネータが開始・工程切替・中断・終了のコマンドを呼ぶ必要がある。ツールは ChatGPT/Claude 全体の実行状態を勝手に監視しない。ホストが中断された場合に再開時刻から遡って実作業を推測しない。最後の確定イベント以降に不明な区間が生じた場合は abandon で記録し、新しい span を開始する。ローカルログが消失したら null を維持する。
品質ゲートの試験運用中に同種の3件以上を計測してボトルネックを比較する。数値から勝手に改善回数・上限を変更しない。停止点と既存作品は維持する。

```sh
node --test tests/cycle-timing.test.mjs tests/quality-review.test.mjs
```

