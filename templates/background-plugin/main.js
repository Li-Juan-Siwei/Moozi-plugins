(function () {
  "use strict";

  const { h, ref, onMounted } = window.Vue;
  const ATTR = "data-template-bg";
  const SETTINGS_KEY = "settings";
  const SETTINGS_EVENT = "template-bg:settings-changed";
  const DEFAULTS = { enabled: true };

  function normalize(raw) {
    return { ...DEFAULTS, ...(raw && typeof raw === "object" ? raw : {}) };
  }

  async function loadAndApply() {
    let settings = DEFAULTS;
    try {
      const res = await electronAPI.loadModuleData(SETTINGS_KEY);
      if (res && res.success) settings = normalize(res.data);
    } catch {
      /* 读取失败保持默认 */
    }
    document.documentElement.toggleAttribute(ATTR, !!settings.enabled);
  }

  window.addEventListener(SETTINGS_EVENT, loadAndApply);
  window.addEventListener("workspace-changed", loadAndApply);

  // 停用/卸载/热重载时撤销副作用
  if (window.registerPluginCleanup) {
    window.registerPluginCleanup(() => {
      window.removeEventListener(SETTINGS_EVENT, loadAndApply);
      window.removeEventListener("workspace-changed", loadAndApply);
      document.documentElement.removeAttribute(ATTR);
    });
  }

  const Settings = {
    name: "TemplateBackgroundSettings",
    setup() {
      const enabled = ref(true);
      onMounted(async () => {
        try {
          const res = await electronAPI.loadModuleData(SETTINGS_KEY);
          if (res && res.success) enabled.value = normalize(res.data).enabled;
        } catch {
          /* 保持默认 */
        }
      });
      const save = async () => {
        await electronAPI.saveModuleData(SETTINGS_KEY, { enabled: enabled.value });
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
      };
      return { enabled, save };
    },
    render() {
      return h("div", { class: "template-bg-settings" }, [
        h("label", {}, [
          h("input", {
            type: "checkbox",
            checked: this.enabled,
            onChange: (e) => {
              this.enabled = e.target.checked;
              this.save();
            },
          }),
          " 启用视觉增强",
        ]),
      ]);
    },
  };

  window.registerPluginModule({
    key: "template-background-plugin",
    label: "我的后台插件",
    icon: "",
    location: "background",
    // background 不渲染面板，但 component 必填，传空壳
    component: { name: "TemplateBackgroundStub", render: () => null },
    settingsComponent: Settings,
  });

  loadAndApply();
})();
