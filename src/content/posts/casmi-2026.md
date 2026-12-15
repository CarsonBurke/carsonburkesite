---
title: Principled Engineering Is All You Need
date: 2026-12-14
summary: 1st place in Enveda CASMI 2026
tags: ML, PyTorch, Mass Spectrometry, Kaggle
code: https://github.com/CarsonBurke/casmi
discussion: https://www.kaggle.com/competitions/enveda-CASMI26-molecule-id-mass-spectra/writeups/1st-place-principled-engineering-is-all-you-need
---

![Public vs. Private leaderboard shakeup across all 7,425 teams in Enveda CASMI 2026: 97.6% of teams at or above 0.50 public crashed to 0.40 or below on private, including 797 teams stacked on 0.532 public / 0.370 private and public #1 dropping from 0.595 to 0.386, while MarvinTMB moved up 2,452 places from 0.529 public to #1 at 0.509 private](casmi-shakeup.webp "Public vs. private leaderboard across all 7,425 teams.")

At the time of writing I am #1 at 0.509. I moved up from 2452th place on the public leaderboard.  
In this post I am focusing on my epistemics and approach, which I think is more informative in the era of agents.

I was actually quite upset near the end. I thought I had put in good effort to understand the problem and break it into solvable parts, and then to remove the bottlenecks to accuracy. Yet I was below even the top notebooks in public leaderboard score.

However, from some reading of the public notebooks and considering their optimization process - that of stacking hundreds of marginal changes and selecting based on public score performance - I guessed they were ripe for overfitting; though, I did not expect them to overfit as much as they did. From my reading, public notebooks start showing up at about #500 at 0.377 and below (0.132 below my score) on the private LB.

My primary process, at a macro level, was to find bottlenecks and solve them[^1]. I suspected that standard solutions like GLACIER, ICEBERG, FPNet, etc. would hurt how much score I could get instead of custom solutions. And I think more importantly, I tried to squash hardcoded and baseless rules (agents love to do this, and it's tempting) even if they happen to perform better. Part of this is to avoid overfitting, and part of this is that I thought there were better solutions and I could get there with principles, which I think turned out to be true. I have some hardcoded rules still, but fewer. examples of things I avoided are which I saw in notebooks:

- no library-cosine shields
- no rank-1 locks or swap margins
- no ppm-based reordering
- no rules based on training-set membership
- no NP-likeness overrides
- no popularity term at ranking time

My solution is far from optimal. For the last week I had tried to fundamentally change approaches (this is what you see in main branch). I was bogged down by suboptimal solutions: ensembles where one model would've made more sense; lossy solutions such as LightGBM ranker that only saw scalar features[^2]; z-scoring across my 5 physics engines (🤮); the de novo model taking only the first formula; and a ton of slop documentation that allowed my agents to narrativize and get themselves into delusions[^3]. I also had eval problems, where it wasn't very predictive of LB score for NP, in part because of accidental data sharing between eval and training. I solved all of this and overall made what I think were big improvements, but it didn't catch up to v13 by the time the competition ended. If I had focused on learning the mechanics of the competition from the start, I could have iterated much faster, used a lot less tokens, and gotten a much better score.

![Architecture of the 1st-place CASMI 2026 solution](casmi-architecture.webp "Architecture of the v13 submission.")

The code and details of my implementation are [here](https://github.com/CarsonBurke/casmi). I didn't read or write a single line of code in this competition, my focus was on ideas and solutions[^4].

You can contact me at [carson@carsonburke.com](mailto:carson@carsonburke.com). If you have questions about my solution details, it would make more sense to clone the repo and ask agents instead.

[^1]: Much of my workflow was focusing entirely on one component for hours. From my own reading and understanding, as well as investigations and proposals from agents (many of which are horrible, with some gems) I could get an idea of where information (and thus accuracy) was getting lost and what the best solutions likely are, and then try them, eventually verifying on my offline eval. I'll note that I don't treat eval as truth: I'd much prefer an idea that makes sense but scores less than one that is incoherent and scores better.

[^2]: I believe a neural ranker that sees much of what the forward/inverse/de novo models saw when making their decisions would perform much better. In my main branch I have a neural ranker that I'm much happier with, but I didn't have time to see it through to a proper submission.

[^3]: agents who were tasked to inform me and investigate problems would defer to documentation instead of code, even for things code would answer much better (more detailed, harder to get wrong). I tried to have good rules around how to maintain documentation, but it didn't help much. Agents love telling stories and being lazy, it seems, and forcing them to read the code and come to their own conclusions appeared to help. Eventually I deleted all documentation and code comments, outside of eval records.

[^4]: Gemini Neon is a beast at writing kernels and overall optimizing training/inference pipelines. It probably sped up my runs by 10x in aggregate over Opus/Fable.
