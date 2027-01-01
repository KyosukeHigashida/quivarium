// 走る場所は画面いっぱいの盤なので、一枚の文書として囲い、展示ページの文字や配置と分ける。
export async function mount(root) {
  const stage = document.createElement('iframe');
  stage.title = '天翔ける轍。二輪車で九つの宇宙を走る';
  stage.dataset.workSurface = '星空と面が端まで続く、宇宙への窓';
  const loaded = new Promise((resolve, reject) => {
    stage.onload = resolve;
    stage.onerror = () => reject(Error('Could not load ' + stage.src));
  });
  stage.src = new URL('./media/stage.htm', import.meta.url);
  root.replaceChildren(stage);
  await loaded;
  // 起動時の案内は、走る用意ができると消える。
  if (!stage.contentDocument || stage.contentDocument.getElementById('boot')) {
    throw Error('The stage did not start.');
  }
  root.dataset.ready = 'true';
  return {
    // 文書ごと取り除くので、描画、監視、キー操作は残らない。
    destroy() {
      stage.remove();
      delete root.dataset.ready;
    },
  };
}
