"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// un article du panier
type Item = {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  quantity: number;
};

// le panier complet
type Cart = {
  items: Item[];
  count: number;
  total: number;
};

// ce que les composants peuvent utiliser avec useCart
type CartContextType = {
  cart: Cart;
  add: (productId: string, quantity?: number) => Promise<string | null>;
  setQty: (productId: string, quantity: number) => Promise<string | null>;
  remove: (productId: string) => Promise<string | null>;
  refresh: () => void;
};

// panier vide au démarrage ou si pas connecté
const emptyCart: Cart = { items: [], count: 0, total: 0 };

// pour que l'ensemble du site puisse avoir accès a 'lensemble du panier
const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>(emptyCart);
  const router = useRouter();

  // au chargement du site on récupère le panier
  //    si pas connecté on garde le panier vide
  const refresh = useCallback(() => {
    return fetch("/api/basket").then(async (res) => {
      if (res.ok) setCart(await res.json());
      return res.ok;
    });
  }, []);

  // puis on ouvre le websocket : quand le panier change dans un autre onglet / appareil,
  // le serveur envoie refresh et on recharge le panier
  useEffect(() => {
    let ws: WebSocket | undefined;
    //charge le panier et stop si pas co
    refresh().then((loggedIn) => {
      if (!loggedIn) return;
      // ca va lancer le server upgrade donc passer e n  web socket dans server.mjs
      //
      ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/basket`);
      ws.onmessage = () => refresh();
    });

    // on ferme la connexion quand le composant disparaît
    return () => ws?.close();
  }, [refresh]);

  // on lit la réponse de l'api
  // ok -> on range le panier à jour dans la cartcontext, et on renvoie null pour avoid lerreur
  // pas connecté on envoie vers la page de connexion
  // autre erreur on renvoie le message d'erreur les stock inssufisant et eautre
  async function handle(res: Response) {
    if (res.ok) {
      setCart(await res.json());
      return null;
    }
    if (res.status === 401) {
      router.push("/login");
      return "Non connecté";
    }
    const data = await res.json();
    return data.error;
  }

  // ajoute un article (post)
  async function add(productId: string, quantity = 1) {
    const res = await fetch("/api/basket/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity }),
    });
    return handle(res);
  }

  // change la quantité d'un article (patch)
  async function setQty(productId: string, quantity: number) {
    const res = await fetch(`/api/basket/items/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    return handle(res);
  }

  // enlève un article (delete)
  async function remove(productId: string) {
    const res = await fetch(`/api/basket/items/${productId}`, {
      method: "DELETE",
    });
    return handle(res);
  }

  // on met le panier et les fonctions dans la boîte
  return (
    <CartContext.Provider value={{ cart, add, setQty, remove, refresh }}>
      {children}
    </CartContext.Provider>
  );
}

// raccourci pour les composants va permettre de direct pour utilsier cartprovider 
// en utilisant la fonction on va pouvoir utilsier les get patch delete et acceter au panier
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart doit être utilisé dans <CartProvider>");
  }
  return context;
}
