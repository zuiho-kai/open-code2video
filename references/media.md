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
