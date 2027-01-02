# 移植元と差異

2027-01-02（日本時間）。ブランチ `claude/invariant-puzzle-v12-finish` の `production/ideas/invariant-puzzle-v12/prototype/`（96dcd56）。著者の決定で公開した。題名も著者の依頼で、仮題「不変量パズル」から改めた。

- 機能の最初の実装は Codex（`codex/invariant-puzzle-v12`、ae27a597、[依頼 #253](https://github.com/KyosukeHigashida/quivarium/issues/253)）、造形・動き・文案と大きな盤は Claude。経過と詳しい検証方法は移植元の README にある。
- 遊び方、数学、絵は変えていない。`dist/model.js` は ES モジュールの `model.js` にした。ほかの部品は `media/` に同じ名前で置いた。
- 裏、裏の裏、大きな盤の下にあった解説は、展示ページの解題と「数学的な背景」にまとめた。
- 2027-01-02（日本時間）、触った人の感想を著者から受けて、裏の導線を組み直した。移植元は `claude/sliding-puzzle-guidance`（9cf18c0）の同じ場所。直した理由と仕組みは、その README の「触ってもらった感想を受けて直したこと」にある。
- 公開中の「スライドパズルの二つの世界」（`sliding-puzzle-invariant`）とは別の作品で、コードも共有しない。
- 外部の素材とライブラリは使っていない。
