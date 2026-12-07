---
name: project-brief-writer
description: Write a short project brief for a CRM, ERP, automation, dashboard, AI assistant or website project, ready to send to Kelin Studio. Use when a user wants to contact Kelin Studio, asks for help describing what they need built, or answers Kelin's discovery questions.
---

# Writing a brief for Kelin Studio

Goal: a message the Kelin team can scope from, in under 250 words, in the user's own voice.

1. Call `get_discovery_questions`. Ask the user a few at a time and accept short answers. Skip what they do not know and say so in the brief.
2. Write the brief with these parts, as plain sentences or a short list:
   - Business: what it does, size, countries.
   - Today: the tools, spreadsheets or chat groups the work runs on now.
   - Problem: where time or money leaks, with a number if the user has one.
   - Must keep: systems that stay (accounting, e-commerce, POS, WhatsApp).
   - Users: who uses it daily, who approves.
   - Success: what a good result looks like in 3 months.
   - Timing: any date it must be live by, and why.
3. Do not add prices, budgets the user did not state, or claims about Kelin. Do not invent facts.
4. Show the user the brief with their name, email and company. Ask if they want it sent.
5. On a clear yes, call `submit_enquiry` with `confirm: true` and the same text. Before that, call it with `confirm: false` if the user wants to see the exact preview.
6. Offer `book_call` as an alternative or addition.

Kelin replies by email. Pricing is discussed after a first call.
