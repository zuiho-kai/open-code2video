# 本地素材与可选 Fal 接口

先确认人物或其他关键主体是否有现成获准素材。素材放到工程的 public 中，剧本 src 为相对路径。正常预览、出片和验收不运行付费脚本。本文命令以原模板目录为工作目录。

## 离线导入

直接使用本地片段不需要参考图。若想验证 5 秒 MP4 并缓存，运行下列命令。参考图只参与缓存标识，人物外观由原始画面决定。

```sh
python ../../scripts/gen_clip.py --ref public/lead.png --prompt "窗边写字" --import-clip source/01.mp4 --out public/clips/new.mp4
```

导入文件、参考图、模型、动作和参数影响哈希，改输出路径不影响缓存。导入与远端的缓存分开。已有 8 秒或其他长度的视频直接交给 src，长镜头取用范围由 seconds 决定，短片段不能覆盖长镜头时先修剪辑点。

## 可选收费模式

必须先取得外发和费用授权。把 VIDEO_API_KEY 仅设在素材进程或该目录的 .env，不能写入 public、studio.env、剧本或仓库。已有同一角色的参考图时跳过第一条。以下命令可能各自提交收费任务。

```sh
python ../../scripts/gen_clip.py --portrait "主体与光线" --out public/lead.png
python ../../scripts/gen_clip.py --ref public/lead.png --prompt "一致的角色和镜头动作" --out public/clips/new.mp4
```

每镜请求 5 秒，所有角色镜头共用同一参考图。相同命令可恢复已记录的轮询。若创建请求后状态未知，先到服务商后台查账和任务，切勿删除 .job.json 自动重投。缓存、回执与密钥不进入交付包。

接口参考 [Fal 队列](https://fal.ai/docs/documentation/model-apis/inference/queue)、[FLUX Schnell](https://fal.ai/models/fal-ai/flux/schnell/api) 和 [Kling 2.6 Pro](https://fal.ai/models/fal-ai/kling-video/v2.6/pro/image-to-video/api)。本地版只验证了模拟请求，未验证真实付费结果。

### 选择视频模型

默认 endpoint 为 `fal-ai/kling-video/v2.6/pro/image-to-video`。可通过 `VIDEO_MODEL` 环境变量或当前工作目录的 `.env` 文件设置视频模型，也可用 `--model` 为单次命令指定。优先级为 `--model` > 进程环境变量 `VIDEO_MODEL` > `.env` 中的 `VIDEO_MODEL` > 默认值。模型值必须是相对 fal 模型路径，不能是完整 URL、空值、以斜线开头、含 `..` 或控制字符的字符串。

在模板目录的 `.env` 中设置，例如

```dotenv
VIDEO_MODEL=fal-ai/kling-video/v2.6/pro/image-to-video
```

单次命令覆盖，例如

```sh
python ../../scripts/gen_clip.py --ref public/lead.png --prompt "一致的角色和镜头动作" --model fal-ai/kling-video/v2.6/pro/image-to-video --out public/clips/new.mp4
```

可将该设置指向 fal 当前提供的较新 Kling、MiniMax / Hailuo 或 Seedance endpoint，无需固定使用 v2.6/pro。切换前先核对 endpoint 的 API schema 和账户权限。脚本仍发送 `prompt`、`duration="5"`、`generate_audio=false`、`start_image_url`，并要求返回 `video.url` 和完整 5 秒 MP4。字段不同的 endpoint 需要适配，单纯改名不保证兼容。此设置不捆绑服务或模型权重。

选定模型仍参与 SHA-256 缓存键。`--import-clip` 保持离线，不读取 `VIDEO_MODEL` 配置，不提交远端任务。参考图模型保持 FLUX Schnell 不变。
