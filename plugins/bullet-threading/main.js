(function () {
  'use strict';

  /**
   * 列表穿线：后台增强插件（location: 'background'，无按钮无面板）。
   * 原理：纯 CSS 增强——复用内置缩进参考线（.indent-line）作竖向轨道，
   * 用 gutter::before 补画圆角弯头连接子项标记；不写入文档正文，
   * 停用插件（宿主移除 style.css）即恢复原样。
   * hover 模式的「聚焦链」类名（.bt-focus）由宿主 listThreadFocus 扩展经
   * ProseMirror decoration 管道打/摘，本插件不触碰编辑器 DOM（旧实现
   * selectionchange + classList 会让 PM 把列表项整块重建：划选高亮闪烁、
   * 拖拽手柄菜单失效）；旧版宿主无该扩展时聚焦链不生效、仅悬停路径可用，
   * 属优雅降级。
   * 显示模式经「设置 → 插件 → 已下载 → 设置」调整，
   * 存储走插件隔离存储（plugin/bullet-threading/settings）。
   */
  const PLUGIN_ID = 'bullet-threading';
  const SETTINGS_EVENT = 'bullet-threading:settings-changed';
  const MODE_APPLIED_EVENT = 'bullet-threading:mode-applied';
  const DEFAULTS = { mode: 'hover' };

  const { h, ref, onMounted } = window.Vue;

  // ===== 设置应用 =====

  function normalizeSettings(raw) {
    const s = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
    if (!['always', 'hover'].includes(s.mode)) s.mode = DEFAULTS.mode;
    return s;
  }

  // 规则全部由 style.css 按属性选择器决定，这里只负责把模式写到文档根；
  // 属性缺失时 style.css 全部规则不生效（等于关闭）。
  // 写完后广播 mode-applied：宿主 listThreadFocus 扩展监听该事件重算聚焦链装饰
  //（模式切换本身不产生编辑器事务，不重算则聚焦链要等下一次光标移动才更新）
  function applySettings(settings) {
    const s = normalizeSettings(settings);
    document.documentElement.setAttribute('data-bt-mode', s.mode);
    window.dispatchEvent(new CustomEvent(MODE_APPLIED_EVENT));
  }

  // 先用默认值立即生效，避免等待 IPC 期间没有连线
  applySettings(DEFAULTS);

  async function loadAndApply() {
    try {
      const res = await electronAPI.loadModuleData('settings');
      applySettings(res && res.success ? res.data : null);
    } catch (e) {
      /* 读取失败保持默认/现状 */
    }
  }

  // 设置面板保存后广播，主逻辑即时重载（两个组件同窗口，经 window 事件通信）
  window.addEventListener(SETTINGS_EVENT, loadAndApply);

  // ===== 设置面板（在设置弹窗的插件弹层中渲染） =====

  const MODE_OPTIONS = [
    { key: 'hover', label: '悬停或选中时显示', desc: '只有鼠标悬停或光标进入的列表块（含其整个子树）显示穿线，其余区域不显示任何连线' },
    { key: 'always', label: '常驻显示', desc: '所有嵌套列表的穿线弯头始终可见；缩进参考线保持编辑器原生形态，不受插件影响' }
  ];

  const BulletThreadingSettings = {
    name: 'BulletThreadingSettings',
    setup() {
      const mode = ref(DEFAULTS.mode);

      onMounted(async () => {
        try {
          const res = await electronAPI.loadModuleData('settings');
          mode.value = normalizeSettings(res && res.success ? res.data : null).mode;
        } catch (e) {
          /* 保持默认 */
        }
      });

      const onModeChange = (e) => {
        mode.value = e.target.value;
        persist();
      };

      const persist = async () => {
        try {
          await electronAPI.saveModuleData('settings', { mode: mode.value });
        } catch (e) {
          /* 存储失败不阻断界面 */
        }
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
      };

      return { mode, MODE_OPTIONS, onModeChange };
    },
    render() {
      return h('div', { class: 'bt-settings' }, [
        h('div', { class: 'bt-settings-group' }, [
          h('div', { class: 'bt-settings-label' }, '显示模式'),
          ...this.MODE_OPTIONS.map(opt =>
            h('label', { class: 'bt-settings-radio', key: opt.key }, [
              h('input', {
                type: 'radio',
                name: 'bt-mode',
                value: opt.key,
                checked: this.mode === opt.key,
                onChange: this.onModeChange
              }),
              h('span', { class: 'bt-settings-radio-text' }, [
                h('span', { class: 'bt-settings-radio-name' }, opt.label),
                h('span', { class: 'bt-settings-radio-desc' }, opt.desc)
              ])
            ])
          )
        ]),
        h('p', { class: 'bt-settings-hint' },
          '穿线的颜色与粗细跟随「设置 → 编辑器 → 缩进参考线」的层级配置；无序圆点、有序序号、待办复选框、三角折叠四种列表项均可连接。穿线为视觉叠加，不写入正文。')
      ]);
    }
  };

  // ===== 注册（background：无按钮无面板，注册纳入统一生命周期） =====

  window.registerPluginModule({
    key: PLUGIN_ID,
    label: '列表穿线',
    icon: '',
    location: 'background',
    // background 无面板，component 仅占位不渲染
    component: { name: 'BulletThreadingStub', render: () => null },
    settingsComponent: BulletThreadingSettings
  });

  loadAndApply();

  console.log('[BulletThreading] 插件已注册');
})();
