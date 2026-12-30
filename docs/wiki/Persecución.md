# Persecución


![Persecución](https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main/docs/screenshots/chase.webp)

- *Panel → Exploración → Persecución* calcula la probabilidad de escapar con la tabla de huida de La Marca del Este: 50 % si huyen 4 o menos, 35 % de 5 a 12, 25 % de 13 a 24 y 10 % si son más.
- Si los perseguidores os superan en número entre un 26 % y un 75 %, sumad 20, 15, 10 o 15 puntos según vuestro tamaño; si os superan en más, 40, 25, 25 o 25. Los grupos grandes son más lentos.
- El terreno donde está el grupo suma su modificador de huida (bosque +15, selva +25, pantano +20…), que puedes cambiar en cada terreno. Un ajuste libre cubre monturas, conjuros o lo que decidas.
- *Tirar huida* publica la tirada en el chat. API: `api.chase.chance({ fleeing, pursuers, terrain })` y `api.chase.roll(...)`.


---
[Inicio de la wiki](Home.md) · [Guías paso a paso](Guías-paso-a-paso.md)
