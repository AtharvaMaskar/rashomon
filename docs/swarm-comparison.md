# Do agents that share ideas get stuck?

## Test 1: we expected our design to win, and it did not

Run on 23 December 2026. Both swarms used Claude Sonnet 5.6, 3 teams, 20 calls per run and 3 runs. The rules were written before the first call, and the raw data is in [`runs/basin-comparison`](../runs/basin-comparison).

- **Ordinary swarm:** every team saw every suggestion, and chose where to look next.
- **Our first design:** teams worked apart. Plain code moved a team after 5 repeats in a row.

| Average of 3 runs | Ordinary | Ours |
|---|---|---|
| Different regions reached (main measure) | 85 | 85.67 |
| Squares of the map touched, out of 60 | 20 | 3 |
| Suggestions that were repeats | 2.3% | 11.7% |
| Share of suggestions in one function | 15% | 35% |

The main measure was a tie. On the other three, the ordinary swarm did better. Our teams kept finding small variations of the same thing, so they almost never reached 5 repeats in a row, and stayed where they started. Our own swarm was the one that got stuck.

## Test 2: rules fixed before running

**New design ("guided").** Teams see a plain list of every input already tried, but not other teams' reasons. After every call, plain code sends the team to the least explored square that no other team holds. The scout does not choose.

**Compared with** a fresh run of the same ordinary swarm. Same model, starting squares, 3 teams, 20 calls per run, up to 5 suggestions per call and 3 runs each.

**We report**, for every run: different regions, squares touched, share of repeats, share in one function, and functions visited. No measure is dropped or added afterwards.

**What would count as better:** the new design has fewer repeats and at least as many regions and functions, on average. Touching 20 squares in 20 calls is built into the new design, so squares alone will not be presented as a win.

**What we will do with the result:** publish it whichever way it goes. The night run will use the guided design unless the ordinary swarm reaches at least 10% more regions.

Three runs are a demonstration, not statistical proof.

## Test 2: the result

Raw data: [`runs/swarm-comparison-2`](../runs/swarm-comparison-2).

| Average of 3 runs | Ordinary | Ours, second design |
|---|---|---|
| Different regions reached | **90.33** | 83.67 |
| Suggestions that were repeats | **1.8%** | 2.7% |
| Functions visited, out of 15 | 13 | **15** |
| Share of suggestions in one function | 15% | **10%** |
| Squares touched, out of 60 | 20 | 20 (built into the design) |

**By the rule we set beforehand, our second design did not win.** It needed fewer repeats and at least as many regions, and had neither. It did visit every function in every run, which the ordinary swarm never did.

## What we learned

- **Our first design got stuck, and the second did not.** Repeats fell from 11.7% to 2.7%, and functions visited rose from 3 to 15. The two designs ran in separate tests, so this is an indication.
- **Sharing did not trap these agents.** Our ordinary swarm shared inputs, not opinions, and was given a list of every function and angle. That may be why. We did not test a swarm without that list, so we cannot say sharing is safe in general.
- **Waiting for repeats is a poor way to notice a stuck agent.** Small variations look new. Counting how much of the whole map is untouched caught what counting repeats missed.

The night run uses the second design, following the rule set before the test: the ordinary swarm reached 8% more regions, under the 10% that would have changed our choice. For checking a whole library, we also value that it visits every function.

## Test 4: against a plain swarm with a message board

(Test 3 is about the witnesses: [witness-comparison.md](witness-comparison.md).)

**Why another test.** The "ordinary" swarm in tests 1 and 2 was given a map of functions and angles and a shared list of tried inputs. Those are parts of our own design. We chose this new opponent after losing twice, and it has less help than the last one. A win here would not undo tests 1 and 2, and all of them stay published.

**Rules, fixed before running:**

- **Plain:** three agents share one message board. After each call an agent writes a free message (what it thinks, what looks promising) and picks the function to look at next. It sees the board's latest 30 messages and the list of functions. It has no angles, no map and no list of tried inputs.
- **Guided:** our second design, unchanged from test 2, run again.
- Both: Claude Sonnet 5.6, 20 calls in each run, 3 runs, taking turns, the same three starting functions, the same code and rules shown for the current function.
- **Better means:** fewer repeats, and at least as many different regions and functions, on average. This is the rule from test 2.
- We also report the share of suggestions in the most used function.
- The designs differ in several ways at once, so a difference cannot be put down to the message board alone.
- Nothing is dropped, rerun or added after seeing results. Spending stops at 5 dollars.
