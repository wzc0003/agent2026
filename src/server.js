const express = require("express");
const dotenv = require("dotenv");
const echarts = require("echarts");
const { Resvg } = require("@resvg/resvg-js");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);
const imgbbApiKey = process.env.IMGBB_API_KEY;

app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "echarts-imgbb-renderer" });
});

app.post("/api/echarts/render", async (req, res, next) => {
  try {
    if (!imgbbApiKey) {
      return res.status(500).json({
        error: "Missing IMGBB_API_KEY. Please set it in environment variables.",
      });
    }

    const {
      option,
      width = 1000,
      height = 600,
      fileName = "echarts-render",
      expiration,
    } = req.body || {};

    if (!option || typeof option !== "object") {
      return res.status(400).json({
        error: "Invalid payload: `option` must be a valid ECharts option object.",
      });
    }

    const safeWidth = Number(width);
    const safeHeight = Number(height);

    if (
      !Number.isFinite(safeWidth) ||
      !Number.isFinite(safeHeight) ||
      safeWidth < 100 ||
      safeHeight < 100 ||
      safeWidth > 4000 ||
      safeHeight > 4000
    ) {
      return res.status(400).json({
        error: "`width` and `height` must be numbers between 100 and 4000.",
      });
    }

    const pngBuffer = renderEchartsToPng({
      option,
      width: safeWidth,
      height: safeHeight,
    });

    const uploadResult = await uploadToImgbb({
      apiKey: imgbbApiKey,
      imageBuffer: pngBuffer,
      fileName,
      expiration,
    });

    return res.json({
      success: true,
      url: uploadResult.url,
      displayUrl: uploadResult.displayUrl,
      deleteUrl: uploadResult.deleteUrl,
      mime: "image/png",
      width: safeWidth,
      height: safeHeight,
      sizeBytes: pngBuffer.length,
    });
  } catch (error) {
    return next(error);
  }
});

app.use((err, _req, res, _next) => {
  const message = err && err.message ? err.message : "Internal Server Error";
  res.status(500).json({ error: message });
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

function renderEchartsToPng({ option, width, height }) {
  const chart = echarts.init(null, null, {
    renderer: "svg",
    ssr: true,
    width,
    height,
  });

  chart.setOption(option);
  const svg = chart.renderToSVGString();
  chart.dispose();

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: "width",
      value: width,
    },
  });

  return resvg.render().asPng();
}

async function uploadToImgbb({ apiKey, imageBuffer, fileName, expiration }) {
  const url = new URL("https://api.imgbb.com/1/upload");
  url.searchParams.set("key", apiKey);

  if (expiration !== undefined) {
    const exp = Number(expiration);
    if (!Number.isFinite(exp) || exp < 60 || exp > 15552000) {
      throw new Error("`expiration` must be between 60 and 15552000 seconds.");
    }
    url.searchParams.set("expiration", String(Math.floor(exp)));
  }

  const body = new URLSearchParams();
  body.set("name", String(fileName || "echarts-render"));
  body.set("image", imageBuffer.toString("base64"));

  const response = await fetch(url, {
    method: "POST",
    body,
  });

  const payload = await response.json();

  if (!response.ok || !payload.success || !payload.data) {
    const errorMessage =
      payload && payload.error && payload.error.message
        ? payload.error.message
        : `ImgBB upload failed (HTTP ${response.status})`;
    throw new Error(errorMessage);
  }

  return {
    url: payload.data.url,
    displayUrl: payload.data.display_url,
    deleteUrl: payload.data.delete_url,
  };
}
