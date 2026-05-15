Ran command: `git push`

Pas tout à fait la cause de *l'erreur YouTube*, mais ça peut être la cause du *pourquoi tes modifications ne s'appliquaient pas* !

En fait, si tu oublies de taper `docker rm -f musedrop_server` et que tu essaies de faire un `docker run --name musedrop_server ...`, Docker va te jeter une erreur rouge immédiate dans le terminal du genre :
> *Error response from daemon: Conflict. The container name "/musedrop_server" is already in use.*

**Conséquence :** 
Ta commande `docker run` échoue. L'ancien serveur (avec l'ancien code) n'est pas détruit et continue de tourner tranquillement en arrière-plan. 

Donc si tu voyais la même erreur en boucle tout à l'heure, c'est peut-être parce que tu regardais les logs de l'ancien conteneur qui n'avait jamais été remplacé ! 

C'est pour ça qu'il faut toujours "tuer" l'ancien garde (`rm -f`) avant d'assigner le nouveau garde à la porte (`run --name musedrop_server`).

J'ai vu que tu as bien fait le `git push` ! Tu peux refaire le cycle sur ton VPS, ça devrait être la bonne.