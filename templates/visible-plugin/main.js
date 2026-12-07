(function () {
  "use strict";

  const { h, ref, onMounted } = window.Vue;

  const TemplatePanel = {
    name: "TemplatePanel",
    setup() {
      const count = ref(0);
      const loading = ref(true);

      onMounted(() => {
        // 标题栏插件会在应用启动时全部挂载，重活应放到面板首次可见时再做
        loading.value = false;
      });

      return { count, loading };
    },
    render() {
      if (this.loading) {
        return h("div", { class: "template-plugin" }, "加载中…");
      }
      return h("div", { class: "template-plugin" }, [
        h("h2", {}, "我的插件"),
        h("p", { class: "template-plugin-hint" }, "这是 visible-plugin 模板，复制后修改 manifest 与组件即可。"),
        h("button", { class: "template-plugin-btn", onClick: () => this.count++ }, `点击次数：${this.count}`),
      ]);
    },
  };

  window.registerPluginModule({
    key: "my-plugin",
    label: "我的插件",
    icon: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/><path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/></svg>',
    component: TemplatePanel,
  });

  if (window.registerPluginCommand) {
    window.registerPluginCommand({
      key: "open",
      label: "我的插件：打开面板",
      group: "我的插件",
      run: () => {
        // 模块面板由标题栏/右侧栏按钮打开；命令里只做提示或数据操作
        console.log("[my-plugin] command run");
      },
    });
  }
})();
