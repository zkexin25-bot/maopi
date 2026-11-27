# 生图 Dify 工作流

单 Agent 文件：

- 毛坯房：`rough-shell-single-agent-dify-1.7.1.yml`
- 精装空房：`finished-room-single-agent-dify-1.7.1.yml`

两个文件均参考 `商品替换-位置智能识别-new测试版.yml` 的 Dify DSL、模型插件和视觉节点写法生成，目标版本为 Dify 1.7.1。流程只调用一次多模态融合模型，不调用最终生图模型。

旧的双调用版本保留为 `rough-shell-step1-step2-dify-1.7.1.yml`，仅用于对照。

## 图片顺序

1. 图 1：无编号原始毛坯房。
2. 图 2：同一房间的点位标注图。
3. 图 3：位置 1 商品图。
4. 图 4：位置 2 商品图。
5. 图 5：位置 3 商品图。

没有商品图的点位不占图片序号，在 `point_manifest` 中填写文字要求。

## point_manifest 示例

```json
[
  {
    "point_id": 1,
    "x_percent": 26.6,
    "y_percent": 53.7,
    "input_type": "product_image_and_text",
    "product_image_index": 3,
    "product_name": "沙发组合.jpg",
    "requirement": "整套保留地毯、装饰凳、茶几与主沙发的相对布局"
  },
  {
    "point_id": 2,
    "x_percent": 74.7,
    "y_percent": 42.4,
    "input_type": "text_only",
    "product_image_index": null,
    "product_name": "",
    "requirement": "在这里设计一组完整电视墙，电视正对主沙发"
  }
]
```

## 单次调用

一个 `毛坯全案融合 Agent` 同时读取原图、点位图、商品图、房间类型、Style DNA 和补充输入，并在一次调用中完成：

- 结构、镜头和毛坯面的识别。
- 点位所在表面与最近墙面的判断。
- 商品单品/组合及身份约束的识别。
- Style DNA、硬装、灯光、家具和软装的融合。
- 点位布局、验收项和最终生图提示词的输出。

精装版使用相同的单次调用结构，但会先建立硬装锁：

- 保留现有墙地顶、门窗、踢脚线、门套、固定柜体、固定灯具和固定洁具。
- Style DNA 只转译到家具、可移动灯具、窗帘、地毯、挂画与饰品。
- 只有点位、商品或文字明确要求时，才替换现有可移动物件。

## 模型配置

唯一的视觉 LLM 节点默认填写 `gemini-3.1-pro-preview`，Provider 沿用参考文件的 `openai_api_compatible` 插件。导入后如果当前 Dify 环境中的模型名称不同，只需在该节点内切换到已配置的多模态模型，不需要改工作流结构或提示词。

## API 主要输出

- `final_image_prompt`：交给最终生图模型的唯一完整提示词。工作台对 Dify 返回值原样发送，不再追加业务规则或负向提示词。
- `negative_prompt`：负向提示词。
- `placement_plan`：点位与商品布局 JSON。
- `fusion_result`：包含场景识别、风格应用、硬装、灯光、点位商品和验收项的完整融合结果。
- `warnings`：需要人工复核的问题。

`final_image_prompt` 必须自身包含结构或硬装边界、Style DNA 转译结果、空间功能、点位落面、商品身份与组合布局、灯光、验收规则和负向要求。同时兼容独立多图输入与综合参考板回退；禁止依赖其他 JSON 字段补全最终生图指令。
