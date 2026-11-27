# 毛坯生图工作台 Demo

面向毛坯房全案设计和精装空房软装搭配的多模态生图工作台。用户可以上传房间图、标记摆放点位、上传商品图、选择平台 Style DNA 或智能默认风格参考图，再通过融合 Agent 生成方案并调用外部生图模型输出效果图。

## 当前能力

- 毛坯房全案与精装空房软装两种空间模式
- 最多 3 个可拖动点位，每个点位支持商品图和补充文字
- 平台风格库与 Style DNA
- 智能默认模式，可上传风格参考图替代 Style DNA
- 融合 Agent 读取原图、点位图、商品图、房间类型和风格信息
- 最终模型接收原始房间图、点位图和独立商品原图
- 多图接口不兼容时自动回退到综合参考板
- 跟随原图比例的画布和输出尺寸适配
- 浏览器本地生成记录，保存输入图、商品图、结果、模型版本、提示词和耗时

## 启动

需要 Node.js 18+。

```bash
npm start
```

然后打开 `http://127.0.0.1:4174/`。

## Dify 融合工作流

平台风格模式不再由浏览器直接调用文字模型，而是分别调用两条 Dify Workflow API：

- 毛坯房：`毛坯生图-单Agent融合`
- 精装空房：`精装生图-单Agent融合`

复制 `.env.example` 为 `.env`，填写两条工作流各自的 API Key：

```env
DIFY_BASE_URL=https://agent-server.kujiale.com/v1
ROUGH_DIFY_API_KEY=app-your-rough-workflow-key
FINISHED_DIFY_API_KEY=app-your-finished-workflow-key
```

服务端会把原图、带编号点位图和最多 3 张商品图先上传到 Dify，再提交以下变量：

- `images`
- `point_count`
- `point_manifest`
- `room_type`
- `style_name`
- `style_version`
- `style_dna`
- `supplemental_input`
- `negative_prompt`

`.env` 已被 Git 忽略，不会提交 API Key。

## 最终生图接口

在工作台的连接配置中填写 OpenAI 兼容的 API Base URL 和 API Key。项目使用：

- `GET /models`：同步当前 Key 可用的模型
- `POST /images/edits`：提交原图、点位图、商品图和最终提示词进行生图

最终生图 API Key 由浏览器直接用于请求；选择记住配置时写入当前浏览器的 `localStorage`，不会写入项目文件或 Git 仓库。

## 生成链路

```text
用户输入
  -> 生成点位标注图
  -> 按毛坯/精装状态选择对应 Dify 工作流
  -> 上传原图、点位图和商品图，并传入房间类型与 Style DNA
  -> 输出结构化方案与 final_image_prompt
  -> 系统追加空间、商品忠实度和布局硬规则
  -> 最终生图模型接收原图、商品图和最终提示词
  -> 保存结果与完整生成记录
```

未配置 Key 时，可以点击“本地演示生成”验证页面交互和记录流程。

## 复制到 D 盘

运行 `copy-to-d-drive.cmd` 可以将项目复制到 `D:\rough-image-demo`。
