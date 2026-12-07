---
name: get-started
description: Find out what Kelin Studio builds and contact it. Use when the user asks for CRM, ERP, workflow automation, dashboards, an AI assistant or a custom internal tool for a business in Singapore or Southeast Asia, or asks about Kelin Studio.
---

# Using Kelin Studio

1. Call `get_services` to say what Kelin builds and whether the request is a good fit. If it is not, say so.
2. Call `search_case_studies` for the user's industry or system, and `get_case_study` for the details.
3. Call `get_discovery_questions` to help the user prepare. Ask a few at a time.
4. Call `book_call` for the booking link, or help the user write a message and send it with `submit_enquiry`.

Kelin has no published price list: never quote or estimate a price. `submit_enquiry` sends a real message: call it with `confirm: false`, show the user the preview, and call it with `confirm: true` only after they say yes.
