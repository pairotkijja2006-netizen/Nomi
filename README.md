# Add Nomi to My Personal Portfolio Website

Add a new project called **Nomi** to my existing personal portfolio website. Follow the same project card structure, layout, typography, animations, and visual style as my other projects.

Maintain the existing light and dark modes and ensure that the project is fully responsive on mobile and desktop.

## 1. Project Card

**Project Name:** Nomi

**Project Type:** Agentic AI Application | UBC BizTech KickStart

**Date:** November 2026

**Short Description:**

An agentic AI kitchen companion integrated directly into iMessage that helps users manage groceries, discover personalized recipes, and reduce food waste through intelligent automation.

**Technology Tags:**

- TypeScript
- Node.js
- Google Gemini
- Firebase
- BlueBubbles
- Cloudflare
- Agentic AI

Use the Nomi mascot or promotional image that I provide as the project cover image.

Make the project card clickable, following the same behavior as my existing portfolio projects.

## 2. Project Detail Page

### Project Overview

Nomi is an agentic AI kitchen companion designed to help busy individuals, particularly university students, save money, reduce food waste, and simplify meal preparation.

Unlike traditional grocery management applications, Nomi operates directly through iMessage, eliminating the need to download another application or develop a new daily habit.

Users can send photographs of their grocery receipts or ingredients, receive personalized recipe recommendations, track estimated expiration dates, and access an interactive cooking experience.

**Text it. Stock it. Eat it.**

### Inspiration

As a university student living independently, I frequently found myself purchasing groceries, forgetting about them, and eventually throwing them away after they expired.

Between assignments, exams, and other responsibilities, planning meals and managing groceries became an unnecessary source of stress.

I wanted to create a solution that addressed food waste while also helping students save money and time. Rather than building another application that users would have to remember to check, I decided to integrate an AI companion into a messaging platform they already use every day.

### Key Features

Create a visually engaging feature section with icons or screenshots for each of the following features.

**Multimodal Grocery Recognition**

Users can upload photographs of receipts or ingredients. Gemini analyzes the images, identifies groceries, and estimates expiration dates for user confirmation.

**Persistent Virtual Fridge**

Firebase stores each user's grocery inventory, including ingredient quantities, estimated expiration dates, and dietary preferences.

**Personalized Recipe Generation**

Nomi recommends recipes based on confirmed ingredient availability, dietary restrictions, cooking experience, and available kitchen equipment.

**Interactive Guided Cooking**

Users receive personalized recipe links through iMessage, allowing them to view complete recipes or follow step-by-step cooking instructions with integrated timers.

**Hands-Free Cooking**

Voice commands allow users to navigate cooking instructions and control timers on supported browsers.

**Automatic Inventory Management**

After completing a recipe, users can confirm their ingredient consumption. Nomi updates their virtual fridge and sends an updated inventory summary through iMessage.

**Expiration Reminders**

Nomi helps users identify ingredients approaching their estimated expiration dates and encourages them to use those ingredients before purchasing more groceries.

## 3. Technical Architecture

Create a visually appealing system architecture diagram that explains how Nomi's different technologies communicate.

Use actual HTML, CSS, or SVG components rather than a static screenshot so that the diagram remains responsive and supports light and dark modes.

The architecture should contain the following components:

### iMessage — User Interface

- Incoming text messages
- Grocery receipts
- Ingredient photographs
- Personalized responses

### BlueBubbles — Messaging Infrastructure

- REST API
- Incoming webhooks
- Outgoing message delivery

### Cloudflare Tunnel — Connectivity

- Connects the backend to the locally hosted BlueBubbles server.

### TypeScript and Node.js — Agent Orchestration

- Conversation routing
- Request management
- Message deduplication
- Ingredient validation
- Reusable conversation templates
- Recipe generation management
- Function execution

### Google Gemini — AI Reasoning

- Natural language understanding
- Multimodal image recognition
- Personalized recipe generation
- Structured AI outputs

### Firebase Cloud Firestore — Persistent Memory

- User profiles
- Dietary preferences
- Grocery inventories
- Conversation context
- Saved recipes
- Cooking sessions

### Interactive Cooking Website — Frontend

- Complete recipe view
- Guided cooking
- Voice commands
- Timers
- Inventory consumption confirmation

Show the communication between the components using arrows.

The cooking website should communicate with the backend, which retrieves and updates Firebase data. The backend then sends updated inventory information through BlueBubbles to iMessage.

Make the architecture diagram consistent with the doodle-style design of my portfolio while incorporating Nomi's cream, brown, yellow, and pastel green brand colors.

## 4. Engineering Decisions

Create a section explaining the technical decisions behind Nomi.

### Hybrid Agentic AI Architecture

Instead of relying on Gemini for every operation, I designed Nomi to combine AI reasoning with deterministic programming.

Gemini handles complex tasks such as image recognition, natural language understanding, and personalized recipe generation.

Traditional TypeScript logic handles predictable operations such as inventory calculations, timers, database queries, and predefined responses.

This architecture is designed to minimize unnecessary API calls, reduce operational costs, and improve system reliability.

### Persistent Context and Memory

Unlike a traditional stateless chatbot, Nomi maintains persistent user information through Firebase.

The agent retrieves relevant user preferences and grocery inventory before generating recommendations, allowing it to provide more personalized and context-aware responses.

### Asynchronous Request Management

One challenge was preventing users from triggering multiple competing recipe generation requests by sending messages in quick succession.

The architecture incorporates per-user processing states and message deduplication to address duplicate responses and unnecessary AI API consumption.

### AI Output Validation

AI-generated recommendations must be validated against actual grocery inventory and dietary restrictions.

When an ingredient's availability is unknown, Nomi asks the user for clarification rather than assuming they own it.

## 5. Challenges and Learning Outcomes

One of the biggest challenges I encountered was integrating iMessage while working with a limited development budget.

I initially explored Twilio and Photon, but their pricing structures made them less suitable for a low-budget student project. After researching alternative solutions, I discovered BlueBubbles and established a locally hosted messaging server connected through Cloudflare Tunnel.

Other challenges included maintaining accurate AI conversation context, preventing duplicate responses, improving recipe generation speed, and synchronizing grocery inventories between iMessage and the interactive cooking website.

Through this project, I gained practical experience in:

- Agentic AI system design
- Multimodal AI integration
- REST APIs and webhooks
- NoSQL database architecture
- Asynchronous programming
- Concurrency management
- Persistent memory systems
- Server hosting and network connectivity
- AI API cost optimization
- Full-stack development
- Product development and customer discovery

The most valuable lesson was learning to remain adaptable when initial technical solutions did not work. Instead of abandoning the project because of financial or technical constraints, I continued experimenting until I found a more practical solution.

## 6. Project Impact and Customer Validation

Create a visually prominent statistics section.

**100**

Waitlist sign-ups generated through social media outreach and marketing efforts.

**1**

Messaging platform that users already use daily, with no additional application to download.

**End-to-End Prototype**

Connecting AI reasoning, persistent memory, messaging infrastructure, and interactive cooking assistance.

Clearly identify the 100 sign-ups as waitlist registrations, not active or paying customers.

Mention that the project was developed as part of UBC BizTech KickStart in November 2026.

## 7. Business Model

Include a concise section explaining Nomi's proposed business model.

Nomi follows a trust-first approach by offering its core grocery management, expiration reminders, and recipe recommendation features for free.

Future monetization will focus on convenient grocery reordering through messaging, with a proposed $1.99 transaction fee and a 5% grocery partner commission.

Clearly label this as a proposed future revenue model, rather than an existing revenue stream.

## 8. Try Nomi

Include a prominent "Try Nomi" section where visitors can interact with the actual AI companion.

**Meet your new kitchen companion. No app to download. Just iMessage.**

To start a conversation:

1. Open iMessage on an Apple device.
2. Start a new conversation with nomi670506@gmail.com.
3. Send "Hi" to begin.

Include the Nomi QR code that I provide.

Add a button labeled "Chat with Nomi" that opens the following link:

`sms:nomi670506@gmail.com`

Include a small note explaining that Nomi is currently an early-stage prototype and may occasionally experience minor bugs or limited server availability.

Users must have an active iMessage account. A blue send arrow indicates that iMessage recognizes the recipient. If the arrow appears green, users should check their iMessage settings and verify the recipient address.

Do not embed the entire Nomi backend into my portfolio. The portfolio should link to the existing live Nomi service.

Never expose any Gemini API keys, Firebase Admin credentials, BlueBubbles passwords, or private backend endpoints.

## 9. Demo Video and Screenshots

Place the Nomi demonstration video at the very top of the project detail page, similar to my other projects with gameplay or demonstration videos.

Below the video, create a screenshot gallery showcasing:

- Personalized onboarding through iMessage
- Receipt scanning
- Virtual fridge inventory
- Personalized recipe recommendations
- Guided cooking interface
- Automatic fridge inventory updates

Use the actual media assets that I provide.

Do not fabricate screenshots, testimonials, or application functionality.

If a media asset has not been provided yet, create a clearly identifiable placeholder that I can replace later.

## 10. Project Links

Include buttons for:

- Chat with Nomi
- Devpost
- GitHub
- Project Website

Only display links that I have actually provided. Do not invent URLs or display nonfunctional buttons.

## 11. Future Roadmap

Include a concise future development section covering:

- Calendar-aware meal planning
- Automated grocery reordering
- Improved recipe generation speed
- More accurate ingredient recognition
- Enhanced proactive reminders
- Cross-platform messaging support
- Food waste and money-saving analytics
- Scalable messaging infrastructure

Clearly distinguish existing features, prototype features, and planned functionality.

## 12. Technical Skills

Add the following skills to the project detail page and incorporate relevant new skills into my existing portfolio skills section without duplicating existing entries.

**Programming**

TypeScript, JavaScript, Node.js

**AI and Machine Learning**

Agentic AI, Google Gemini API, Multimodal AI, Prompt Engineering, Structured AI Outputs

**Backend and Infrastructure**

Firebase Cloud Firestore, REST APIs, Webhooks, Cloudflare Tunnel, BlueBubbles, NoSQL Databases

**Software Engineering**

Asynchronous Programming, Concurrency Management, API Integration, System Architecture, Persistent State Management, Full-Stack Development

## 13. Design Requirements

Preserve the existing portfolio's doodle and hand-drawn aesthetic.

Use Nomi's brand colors as accents specifically within this project:

- Cream backgrounds
- Warm brown typography
- Pastel yellow
- Soft green
- Light pink

Include subtle hand-drawn decorations, food-related illustrations, and playful animations without sacrificing professionalism.

The project page should communicate both the entrepreneurial value and technical complexity of Nomi. It should demonstrate that this project is more than a Gemini-powered chatbot: it is an integrated AI system with persistent memory, messaging infrastructure, backend automation, and an interactive frontend.

Preserve all existing portfolio projects, navigation, animations, and light/dark mode functionality.

Inspect the existing codebase and reuse its current components wherever possible instead of unnecessarily rebuilding the website.
