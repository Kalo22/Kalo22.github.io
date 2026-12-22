# Criteria

How to choose and write the news. Add your own guides under "Your guides". That section is sent to Claude with every category and overrides the built-in rules about choice and style.

## Your guides

(empty for now)

## Built-in rules (for your information)

Editing this part changes nothing. The rules are in `scout/summarise.py` and the other scripts. To change one, write a guide above.

- Claude sees only the headline and a short extract of each story. It states nothing that is not in them.
- Pick the most important and most reliable stories of each category. No adverts, shopping deals, quizzes, opinion columns, reviews or podcasts.
- A surprising claim is used only if a second source reports it.
- A story posted in the last 5 days is not posted again. One event appears once.
- Plain technical English, news-report style, key fact first. Headline under 120 characters, summary of 2 to 3 sentences.
- The number of stories per category is set in `categories.json`. A guide cannot raise it.
- Where the news comes from is set in `scout/sources.md`.
