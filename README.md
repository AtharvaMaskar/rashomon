# Rashomon

**Finds the decisions your code made without you, and asks you about them in the morning.**

Rashomon is an overnight crew of AI agents. It tries awkward cases on a private copy of your code, asks three separate AI witnesses what should happen according to your written rules, and compares their answers with what the code really does.

- **They agree, and the code matches:** it adds a test.
- **They agree, but the code differs:** it opens a pull request with a fix, for a person to approve.
- **They disagree:** it saves a question for the morning report.

The witnesses never see the code. Their agreement is a clue, not proof.

## Status

Being built for the [Night Shift hackathon](https://www.wemakedevs.org/hackathons/nightshift), 17 to 23 December 2026. There is no working code here yet.

## Built with

- [Tirion](https://github.com/tirioncode/tirion), the main tool for writing the code
- [Omega](https://github.com/future-agi/omega), which runs the agents
- SonarQube Cloud, which checks every change
- Claude Code, for research, planning and repository setup

## Licence

MIT
