// serveur lance next et websocket sur le meme port
// next ne sait pas gérer les websockets dans ses routes api donc fichier a la racine
import { createServer } from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { jwtVerify } from "jose";
import pg from "pg";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT) || 3000;
const key = new TextEncoder().encode(process.env.SESSION_SECRET);

// liste des connexions pour chaque user, ses onglets ouverts
const clients = new Map();
const backoffice = new Set();
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function isStaff(userId) {
  if (!userId) return false;
  try {
    const { rows } = await db.query("SELECT role FROM flowshopper_users WHERE user_id = $1", [userId]);
    return ["analyste", "admin"].includes(rows[0]?.role);
  } catch {
    return false;
  }
}

// renvoie l'id du user grâce au cookie "session", ou null si pas connecté
async function getUserId(req) {
  const cookies = req.headers.cookie || "";

  // on cherche le cookie "session" parmi tous les cookies
  // récupere lee token jwt, si pas trouvé alors on renvoie null acar pas connecté
  // on regarde tout ce qu'il y a après ; 
  let token = null;
  for (const cookie of cookies.split("; ")) {
    if (cookie.startsWith("session=")) {
      token = cookie.slice("session=".length);
    }
  }
  if (!token) return null;

  // on vérifie que le token est valide
  try {
    const result = await jwtVerify(token, key);
    return result.payload.userId;
  } catch {
    return null;
  }
}

// on prépare next
const app = next({ dev, port });
const handle = app.getRequestHandler();
await app.prepare();

// le serveur http : toutes les requêtes passent ici
const server = createServer((req, res) => {
  // si c'est une modif du panier
  if (req.method !== "GET" && req.url.startsWith("/api/basket")) {
    // quand la réponse est envoyée
    res.on("finish", async () => {
      // si erreur on fait rien
      if (res.statusCode !== 200) return;

      // on dit à tous les onglets du user de recharger le panier
      const userId = await getUserId(req);
      const onglets = clients.get(userId) || [];
      for (const ws of onglets) {
        ws.send("refresh");
      }
    });
  }

  if (req.method !== "GET" && (req.url.startsWith("/api/webhooks") || req.url.startsWith("/api/bo") || req.url.startsWith("/api/events"))) {
    res.on("finish", () => {
      if (res.statusCode !== 200) return;
      for (const ws of backoffice) {
        ws.send("refresh");
      }
    });
  }

  // next s'occupe de la requête comme d'habitude
  handle(req, res);
});

// le serveur websocket
const wss = new WebSocketServer({ noServer: true });

// un navigateur veut ouvrir un websocket cest définit par upgrade
server.on("upgrade", async (req, socket, head) => {
  if (req.url.startsWith("/ws/bo")) {
    if (!(await isStaff(await getUserId(req)))) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      backoffice.add(ws);
      ws.on("close", () => backoffice.delete(ws));
    });
    return;
  }

  // si c'est pas pour le panier on laisse next gérer
  if (!req.url.startsWith("/ws/basket")) return;

  // si pas connecté on refuse
  const userId = await getUserId(req);
  if (!userId) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
    return;
  }

  // on accepte la connexion + transofmre requete en connexinon webspcket
  wss.handleUpgrade(req, socket, head, (ws) => {
    // si le user nest pas dans la map, aors on l'ajt dans la map
    if (!clients.has(userId)) {
      clients.set(userId, new Set());
    }
    // recup les onglet de cet user et l'ajt au websocket
    clients.get(userId).add(ws);

    // onglet fermé on l'enlève de la liste
    ws.on("close", () => {
      clients.get(userId).delete(ws);
    });
  });
});

// on lance le serveur
server.listen(port, () => {
  console.log(`> Prêt sur http://localhost:${port}`);
});
