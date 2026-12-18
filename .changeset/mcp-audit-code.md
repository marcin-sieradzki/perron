---
'@mylder/perron-mcp': minor
---

A new tool, `audit_code`, checks one file's code against Perron's rules. CSS goes through the stylelint config `@mylder/perron` ships, so raw colours, lengths, durations and fonts come back as findings with their lines. TSX and JSX are read for the Perron components and patterns they import: a deprecated one is a finding, with what replaces it, and each entry's `review` rules come back as a checklist with ids such as `Button/DD-4`. The server now depends on `stylelint`.
