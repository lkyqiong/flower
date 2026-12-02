/* Classic script: also runs when an HTML file is opened directly. */
(() => {
  const notice = document.createElement('section');
  notice.id = 'previewNotice';
  notice.setAttribute('role', 'status');
  document.body.appendChild(notice);
  const heading = document.createElement('h1');
  const message = document.createElement('p');
  notice.append(heading, message);

  if (location.protocol === 'file:') {
    document.getElementById('emptyHint').hidden = true;
    heading.textContent = '请用本地预览打开';
    message.textContent = '直接双击 HTML 只能显示界面，无法读取三维模型和材质。请先完整解压，再双击根目录的“启动花.cmd”或同目录的“启动005.cmd”，它会启动本机服务并打开插花页面。';
    const link = document.createElement('a');
    link.href = 'http://127.0.0.1:4173/experiments/005-free-arrangement/' + location.search;
    link.className = 'primary-button';
    link.textContent = '服务已启动？打开三维页面 ↗';
    const note = document.createElement('small');
    note.textContent = '仅在你的电脑上运行，不会发布到公网。若提示拒绝连接，请先运行启动脚本。';
    notice.append(link, note);
    return;
  }

  heading.textContent = '正在准备三维空间';
  message.textContent = '正在读取本地模型、材质与灯光…';
  const showError = text => {
    notice.hidden = true;
    const fatal = document.getElementById('fatal');
    fatal.hidden = false;
    fatal.textContent = text;
  };
  window.addEventListener('arrangement-ready', () => { notice.remove(); }, {once: true});
  window.addEventListener('arrangement-start-failed', () => { notice.hidden = true; }, {once: true});
  const module = document.createElement('script');
  module.type = 'module';
  module.src = 'vendor/arrangement.js?v=005-70-three-works';
  module.onerror = () => showError('三维程序没有成功加载。请通过根目录的“启动花.cmd”打开本地预览；如果仍失败，请保留这个页面供检查。');
  document.head.appendChild(module);
})();
