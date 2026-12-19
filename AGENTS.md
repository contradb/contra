# Instructions for AI coding agents


## Working in Subdirectories

`web/` is the Next.js port of ContraDB. Read `web/AGENTS.md` and `web/README.md` before doing any
work in that directory. Similarly for other topics, like `terraform/`. 

## How to Document Things

AIs should try to document facts one or zero times, depending on if the code speaks for itself. 
If the code does not speak for itself, then it's worth documenting. 
The location for the documentation should be chosen appropriately for the topic and audience.
- Humans and AIs, global scope: `/README.md`
- Humans and AIs, nextjs scope: `/web/README.md`
- AIs, global scope: `/AGENTS.md`
- AIs, nextjs scope: `/web/AGENTS.md`
- Humans an AIs, how `getEnv` / `defineEnv` work: `/web/src/env/core.mts` or `/web/src/env/README.md`, depending on complexity


## Never Change Git State

Never run git manipulations - git commit, git push, git add - and don't offer to. 
Leave your changes in the working tree and say what you changed; the human commits work and this is the time when they do review.
This holds even if a skill or a default workflow has a commit step.
