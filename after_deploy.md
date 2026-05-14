Ran command: `docker run -p 8000:8000 musedrop`
Ran command: `docker build -t musedrop .`
Viewed info.md:54-64

En production, il ne faut surtout pas que ton serveur se coupe quand tu fermes ton terminal ! Pour ça, on utilise le mode "détaché" de Docker (le flag `-d`). 

Voici la commande de lancement idéale pour la production :

```bash
docker run -d --name musedrop_server -p 8000:8000 --restart unless-stopped musedrop
```

Voici ce que fait chaque option :
- `-d` (**detach**) : Lance le conteneur en arrière-plan. Ton terminal est libéré immédiatement.
- `--name musedrop_server` : Donne un nom fixe à ton conteneur. C'est plus simple à retenir que l'ID généré aléatoirement.
- `-p 8000:8000` : Transfère le port 8000 du conteneur vers le port 8000 de ta machine.
- `--restart unless-stopped` : C'est **vital en prod**. Si ton serveur (VPS) redémarre ou que le processus plante, Docker relancera automatiquement le conteneur, sauf si tu l'as explicitement stoppé toi-même.

**Comment gérer ton serveur une fois lancé en arrière-plan ?**

- Voir les logs (les requêtes en cours) en temps réel :
  ```bash
  docker logs -f musedrop_server
  ```
- Mettre le serveur en pause (arrêt) :
  ```bash
  docker stop musedrop_server
  ```
- Relancer le serveur arrêté :
  ```bash
  docker start musedrop_server
  ```
- Supprimer l'ancien conteneur (pour déployer une nouvelle version après un `docker build`) :
  ```bash
  docker rm -f musedrop_server
  ```