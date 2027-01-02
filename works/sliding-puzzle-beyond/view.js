// 表と裏で紙の色も文字も変わるので、一枚の文書として囲い、展示ページの見た目と分ける。
export async function mount(root) {
  const stage = document.createElement('iframe');
  stage.title = 'スライドパズルの裏の裏。駒をすべらせて絵をそろえる盤';
  stage.dataset.workSurface = '扉をくぐると紙の色ごと変わる、三つの世界の盤';
  const loaded = new Promise((resolve, reject) => {
    stage.onload = resolve;
    stage.onerror = () => reject(Error('Could not load ' + stage.src));
  });
  stage.src = new URL('./media/stage.htm', import.meta.url);
  root.replaceChildren(stage);
  await loaded;
  if (!stage.contentDocument?.querySelector('#board .tile')) throw Error('The stage did not start.');
  root.dataset.ready = 'true';
  return {
    // 文書ごと取り除くので、描画、計時、キー操作は残らない。
    destroy() {
      stage.remove();
      delete root.dataset.ready;
    },
  };
}
