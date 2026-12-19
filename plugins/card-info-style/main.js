(function () {
  'use strict';

  /**
   * 卡片信息样式：后台增强插件（location: 'background'，无按钮无面板）。
   * 把选中的样式写到 <html data-card-info-style="...">，对应样式由 style.css 按属性选择器定义，
   * 默认顶部左侧胶囊（不写属性时即内置默认样式）。
   * 设置经「设置 → 插件 → 已下载 → 设置」调整，存储走插件隔离存储（plugin/card-info-style/settings）。
   */
  const PLUGIN_ID = 'card-info-style';
  const SETTINGS_EVENT = 'card-info-style:settings-changed';
  const DEFAULTS = { style: 'pill-left' };

  const { h, ref, onMounted } = window.Vue;

  const STYLE_OPTIONS = [
    { key: 'pill-left', label: '顶部左侧胶囊' },
    { key: 'center', label: '顶部居中' },
    { key: 'pill', label: '顶部右侧胶囊' },
    { key: 'bottom-left', label: '底部左侧胶囊' },
    { key: 'bottom', label: '底部居中' },
    { key: 'bottom-right', label: '底部右侧胶囊' }
  ];

  function normalizeSettings(raw) {
    const s = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
    if (!STYLE_OPTIONS.some((opt) => opt.key === s.style)) s.style = DEFAULTS.style;
    return s;
  }

  function applySettings(settings) {
    const s = normalizeSettings(settings);
    document.documentElement.setAttribute('data-card-info-style', s.style);
  }

  applySettings(DEFAULTS);

  async function loadAndApply() {
    try {
      const res = await electronAPI.loadModuleData('settings');
      applySettings(res && res.success ? res.data : null);
    } catch (e) {
      /* 读取失败保持默认/现状 */
    }
  }

  window.addEventListener(SETTINGS_EVENT, loadAndApply);

  const CardInfoStyleSettings = {
    name: 'CardInfoStyleSettings',
    setup() {
      const style = ref(DEFAULTS.style);

      onMounted(async () => {
        try {
          const res = await electronAPI.loadModuleData('settings');
          style.value = normalizeSettings(res && res.success ? res.data : null).style;
        } catch (e) {
          /* 保持默认 */
        }
      });

      const onStyleChange = async (e) => {
        style.value = e.target.value;
        try {
          await electronAPI.saveModuleData('settings', { style: style.value });
        } catch (e) {
          /* 存储失败不阻断界面 */
        }
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
      };

      return { style, STYLE_OPTIONS, onStyleChange };
    },
    render() {
      return h('div', { class: 'cis-settings' }, [
        h('div', { class: 'cis-settings-group' }, [
          h('label', { class: 'cis-settings-label', for: 'cis-style-select' }, '折叠标题样式'),
          h(
            'select',
            {
              id: 'cis-style-select',
              class: 'cis-settings-select',
              value: this.style,
              onChange: this.onStyleChange
            },
            this.STYLE_OPTIONS.map((opt) =>
              h('option', { key: opt.key, value: opt.key }, opt.label)
            )
          )
        ])
      ]);
    }
  };

  window.registerPluginModule({
    key: PLUGIN_ID,
    label: '卡片信息样式',
    icon: '',
    location: 'background',
    component: { name: 'CardInfoStyleStub', render: () => null },
    settingsComponent: CardInfoStyleSettings
  });

  if (typeof window.registerPluginCleanup === 'function') {
    window.registerPluginCleanup(() => {
      window.removeEventListener(SETTINGS_EVENT, loadAndApply);
      document.documentElement.removeAttribute('data-card-info-style');
    });
  }

  loadAndApply();

  console.log('[CardInfoStyle] 插件已注册');
})();
