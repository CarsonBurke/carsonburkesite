---
title: A Good League is All You Need
date: 2026-10-27
summary: My Kaggriculture solution, 13th of 10,148 teams. A small network with light behavioural cloning and an extensive self-play league.
tags: RL, PPO, LeJEPA, Kaggle
code: https://github.com/CarsonBurke/kaggriculture
discussion: https://www.kaggle.com/competitions/kaggriculture/writeups/a-good-league-is-all-you-need
---

I was pretty excited to apply what I learned from the Orbit Wars competition here. I tried out
a lot of ideas, and some of them worked quite well.

I trained an ~947k parameter actor for about 10 hours on an RTX 5090. Behavioural Cloning on
leaderboard data from Sept. 27/28 and then a PPO self play league.

```pipeline
Leaderboard replays | 27 and 28 Sept | both players ≥ 2600
Behavioural cloning | actor + LeJEPA | 16 epochs
Self-play PPO league | 168 mirror + 64 snapshot games | per wave
```

Highlights:

- About 2 hours before submission I recognized it was buying 3/4 land plots every game, so I
  gave it an entropy bonus. It seemed to improve its movement and trading Δ, but did not fix
  its collapsed strategy in time.
- I should have pretrained my critic on either the leaderboard data I cloned or my BC'd actor,
  and then it probably wouldn't have suffered from said strategy collapse.
- An ~800k parameter [lejepa](https://arxiv.org/html/2511.08544v3) backbone improved learning
  speed a lot, and made it easier to share parameters between the actor and critic without
  worrying about gradient conflict.
- A good league is incredibly important. You want only the toughest opponents, but that is a
  dynamic class, so I did screening of old versions with high posterior σ.
- Win/Draw/Loss CE critic seems to perform better than any soft reward based on bank-margin,
  or dense rewards on asset liquidity (which I figured might work as a proxy for final bank).

![The model's architecture: farm tiles, economy tokens and unit slots feed a shared backbone of farm-local transformers and entity reasoning layers, which feeds the actor's unit and market heads, a training-only LeJEPA predictor, and a centralised win, draw or loss critic that also reads the opponent's private state](kaggriculture-architecture.webp "The model. Policy and LeJEPA gradients both train the shared backbone, and the critic reads it detached.")

![TensorBoard economy charts for the league and self-play games: the absolute bank margin falls from about 25,000 to 1,500, and mean, median, 10th and 90th percentile final money settle between 88,000 and 130,000 over 3,379 iterations](kaggriculture-tensorboard.webp "My final run before submission, in TensorBoard.")

![Bar chart of each of the 239 archived snapshots' win rate against iteration 3379, rising from about 15% for the earliest snapshots to about 50% for the last 100 iterations](kaggriculture-predecessor-win-rate.webp "How often each archived predecessor beats the final submission, counting a draw as half a win.")

[code and more information](https://github.com/CarsonBurke/kaggriculture)
