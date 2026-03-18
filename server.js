const http = require("http");
const path = require("path");
const fs = require("fs");
const { Pool } = require("pg");
const { appEvents } = require("./events");



const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});


function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

function serveStatic(req, res) {
  const urlPath = req.url === "/" ? "/index.html" : req.url;
  const safePath = urlPath.split("?")[0].replaceAll("..", "");
  const filePath = path.join(__dirname, "public", safePath);

  if (!filePath.startsWith(path.join(__dirname, "public"))) {
    res.statusCode = 403;
    res.end("Forbidden");
    return true;
  }

  if (!fs.existsSync(filePath)) return false;

  const ext = path.extname(filePath).toLowerCase();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".png": "image/png",
  };

  res.statusCode = 200;
  res.setHeader("Content-Type", types[ext] || "application/octet-stream");
  fs.createReadStream(filePath).pipe(res);
  return true;
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk.toString("utf-8")));
    req.on("end", () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error("JSON parse error"));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathOnly = url.pathname;

  appEvents.emit("requestLogged", {
    method: req.method,
    path: pathOnly,
    time: new Date().toISOString(),
  });

  if (serveStatic(req, res)) return;

  try {
    // --- LOGIN API ---
    if (req.method === "POST" && pathOnly === "/api/login") {
      const { username, password } = await parseBody(req);
      const result = await pool.query(
        "SELECT id, username FROM users WHERE username = $1 AND password = $2",
        [username, password]
      );
      if (result.rows.length > 0) {
        appEvents.emit("userLoggedIn", result.rows[0]);
        return sendJson(res, 200, { ok: true, user: result.rows[0] });
      }
      return sendJson(res, 401, { ok: false, error: "Логин немесе пароль қате" });
    }

    // --- COURSES & GROUPS API ---
    if (req.method === "GET" && pathOnly === "/api/courses") {
      const result = await pool.query("SELECT * FROM courses ORDER BY id ASC");
      return sendJson(res, 200, { ok: true, courses: result.rows });
    }

    if (req.method === "GET" && pathOnly === "/api/groups") {
      const courseId = url.searchParams.get("courseId");
      const result = await pool.query(
        "SELECT * FROM groups WHERE course_id = $1",
        [courseId]
      );
      return sendJson(res, 200, { ok: true, groups: result.rows });
    }

    // --- SUBJECTS API ---

    //Пәндер санын қайтару
    if (req.method === "GET" && pathOnly === "/api/subjects/count") {
      const result = await pool.query("SELECT COUNT(*) AS total FROM subjects");
      return sendJson(res, 200, {
        ok: true,
        total: parseInt(result.rows[0].total),
      });
    }

    //  Жалпы кредит санын қайтару
    if (req.method === "GET" && pathOnly === "/api/subjects/total-credits") {
      const result = await pool.query(
        "SELECT SUM(credits) AS total FROM subjects"
      );
      return sendJson(res, 200, {
        ok: true,
        totalCredits: parseInt(result.rows[0].total) || 0,
      });
    }

    // 1. Барлық пәндерді алу (жаңасы бірінші)
    if (req.method === "GET" && pathOnly === "/api/subjects") {
      const result = await pool.query(
        "SELECT * FROM subjects ORDER BY created_at DESC"
      );
      return sendJson(res, 200, { ok: true, subjects: result.rows });
    }

    // 2. Жаңа пән қосу
    if (req.method === "POST" && pathOnly === "/api/subjects") {
      const { name, teacher, credits, semester } = await parseBody(req);
      const result = await pool.query(
        `INSERT INTO subjects (name, teacher, credits, semester, created_at)
         VALUES ($1, $2, $3, $4, NOW()) RETURNING *`,
        [name, teacher, credits, semester]
      );
      appEvents.emit("subjectAdded", result.rows[0]);
      return sendJson(res, 201, { ok: true, subject: result.rows[0] });
    }

    // 3. Пәнді өшіру
    if (req.method === "DELETE" && pathOnly.startsWith("/api/subjects/")) {
      const id = pathOnly.split("/").pop();
      await pool.query("DELETE FROM subjects WHERE id = $1", [id]);
      appEvents.emit("subjectDeleted", { id });
      return sendJson(res, 200, { ok: true });
    }

    // --- HEALTH CHECK ---
    if (req.method === "GET" && pathOnly === "/api/health") {
      const dbTest = await pool.query("SELECT NOW()");
      return sendJson(res, 200, {
        status: "UP",
        db: dbTest.rows.length > 0 ? "Connected" : "Error",
      });
    }
  } catch (err) {
    appEvents.emit("errorOccurred", err);
    return sendJson(res, 500, {
      ok: false,
      error: "Серверлік қате: Базамен байланысты тексеріңіз",
    });
  }

  sendJson(res, 404, { ok: false, error: "Маршрут табылмады" });
});

server.listen(PORT, () => {
  console.log(`Сервер қосылды: http://localhost:${PORT}`);
});