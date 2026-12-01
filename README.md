<div align="center">

<img src="public/nomi-mascot.png" width="180" alt="Nomi Mascot">

# 🍳 Nomi

### Your personal AI kitchen companion, one text away.

**Text it. Stock it. Eat it.**

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Gemini](https://img.shields.io/badge/Google_Gemini-886FBF?style=for-the-badge&logo=googlegemini&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![BlueBubbles](https://img.shields.io/badge/BlueBubbles-2196F3?style=for-the-badge)
![iMessage](https://img.shields.io/badge/iMessage-34C759?style=for-the-badge&logo=apple&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

![Status](https://img.shields.io/badge/Status-Early_Prototype-orange)
![Waitlist](https://img.shields.io/badge/Waitlist-100_Signups-brightgreen)
![Event](https://img.shields.io/badge/UBC_BizTech-KickStart_2026-blue)
![Last Commit](https://img.shields.io/github/last-commit/pairotkijja2006-netizen/Nomi)
![Repo Size](https://img.shields.io/github/repo-size/pairotkijja2006-netizen/Nomi)

[Live Website](https://nomi-liard-alpha.vercel.app/)
 •
[Portfolio](https://miopai.com/)
 •
[Report a Bug](https://github.com/pairotkijja2006-netizen/Nomi/issues)

</div>

---

## 📖 Table of Contents

- [About the Project](#-about-the-project)
- [Inspiration](#-inspiration)
- [Try Nomi](#-try-nomi)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Engineering Decisions](#-engineering-decisions)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Customer Validation](#-customer-validation)
- [Challenges and Learning Outcomes](#-challenges-and-learning-outcomes)
- [Future Roadmap](#-future-roadmap)
- [Author](#-author)

---

## 🌟 About the Project

Nomi is an agentic AI kitchen companion designed to help
busy individuals manage groceries, save money, reduce
food waste, and simplify meal preparation.

Unlike traditional grocery management applications,
Nomi integrates directly into iMessage, eliminating
the need to download another application or regularly
update a separate grocery dashboard.

By combining multimodal AI, persistent memory,
personalized recommendations, and backend automation,
Nomi aims to make managing groceries as effortless
as texting a friend.

Developed for **UBC BizTech KickStart — November 2026**.

---

## 💡 Inspiration

As a university student living independently, I often
purchase groceries with the intention of cooking,
only to forget about them until they expire.

Between assignments, exams, and other responsibilities,
managing groceries and planning meals can become
another unnecessary source of stress.

For students living on limited budgets, wasting food
also means wasting money.

I wanted to create a solution that addresses these
problems without introducing another application
that users need to remember to check.

Nomi was created to address four everyday problems:

- Forgetting what ingredients are already available.
- Allowing groceries to expire before using them.
- Purchasing ingredients that are already at home.
- Struggling to turn available groceries into meals.

**Food waste is not always a motivation problem.
Sometimes, it is a memory and coordination problem.**

---

## 📱 Try Nomi

You can interact with Nomi directly through iMessage.

### Getting Started

1. Open Messages on your Apple device.
2. Start a new conversation.
3. Enter `nomi670506@gmail.com`.
4. Send **Hi** to begin.
5. Complete the personalized onboarding conversation.

### Example Messages

- "What do I have in my fridge?"
- "What ingredients should I use soon?"
- "Can you make me a high-protein breakfast?"
- "I want to make a yogurt bowl."
- "Add three eggs to my fridge."
- "What can I cook in 15 minutes?"

You can also send photographs of grocery receipts
or individual ingredients.

> [!IMPORTANT]
> An active iMessage account is required.
> Ensure that the send arrow is blue before sending
> a message. If it appears green, verify your iMessage
> settings and the recipient's email address.

> [!NOTE]
> Nomi is currently an early-stage prototype.
> Users may encounter minor bugs, and availability
> depends on the messaging server being online.

---

## ✨ Key Features

### 🧠 Personalized Onboarding

Nomi learns about each user through a conversational
onboarding process, including:

- Dietary preferences and restrictions.
- Food allergies and intolerances.
- Cooking experience.
- Available kitchen equipment.
- Preferred cooking duration.
- Personal goals and meal preferences.

These preferences are designed to persist across
future conversations.

### 📸 Multimodal Grocery Recognition

Users can send images of grocery receipts, food
packaging, or actual ingredients.

Gemini processes the images to identify groceries,
extract available information, and estimate shelf
lives.

Users can confirm or correct the extracted information
before saving it to their inventory.

### 🧊 Persistent Virtual Fridge

Nomi maintains a personalized grocery inventory
using Firebase Cloud Firestore.

The inventory tracks:

- Ingredient names.
- Available quantities.
- Measurement units.
- Estimated expiration dates.
- Purchase dates when available.
- Remaining ingredients after cooking.

### 🥗 Personalized Recipe Recommendations

Nomi is designed to generate recipes based on:

- Actual grocery inventory.
- Ingredient availability.
- Dietary restrictions.
- Cooking experience.
- Available kitchen equipment.
- Preferred preparation time.

When ingredient availability is uncertain, Nomi
asks users for clarification instead of assuming
they own the ingredient.

### 👨‍🍳 Interactive Guided Cooking

Users can access a mobile-friendly cooking interface
through recipe links sent directly in iMessage.

The interface is designed to support:

- Complete recipe instructions.
- Ingredient measurements.
- Step-by-step guided cooking.
- Integrated cooking timers.
- Cooking progress tracking.
- Voice commands on compatible browsers.

### 🔄 Automatic Inventory Updates

After completing a recipe, users can confirm
the ingredients and quantities they consumed.

The intended workflow deducts these quantities
from their Firebase inventory and sends an
updated fridge summary through iMessage.

### ⏰ Expiration Reminders

Nomi helps users identify ingredients approaching
their estimated expiration dates and encourages
them to use these ingredients first.

Expiration estimates are informational and do
not guarantee that food is safe to consume.

---

## 🏗 System Architecture

Nomi uses a hybrid agentic AI architecture that
combines intelligent reasoning with traditional
software engineering.

```mermaid
flowchart TD
    A["User - iMessage"]
    B["BlueBubbles - Messaging Server"]
    C["Cloudflare Tunnel"]
    D["Nomi Agent - TypeScript / Node.js"]
    E["Google Gemini API"]
    F["Firebase Cloud Firestore"]
    G["Next.js Cooking Website"]
    H["Recipe and Conversation Templates"]

    A <-->|Messages and Images| B
    B <-->|REST API Connectivity| C
    C <--> D
    D <-->|AI Reasoning and Structured Output| E
    D <-->|Persistent Memory and Inventory| F
    D <-->|Deterministic Responses| H
    G <-->|Recipe Retrieval and Completion| D

    style A fill:#dbeafe,stroke:#3178c6,color:#222
    style B fill:#dbeafe,stroke:#2196f3,color:#222
    style C fill:#ffedd5,stroke:#f38020,color:#222
    style D fill:#fef3c7,stroke:#d97706,color:#222
    style E fill:#ede9fe,stroke:#8b5cf6,color:#222
    style F fill:#fef3c7,stroke:#f59e0b,color:#222
    style G fill:#dcfce7,stroke:#22c55e,color:#222
    style H fill:#fce7f3,stroke:#ec4899,color:#222
```

### System Workflow

1. The user sends a message or image through iMessage.
2. BlueBubbles receives the message.
3. The backend identifies the user and retrieves
   relevant information from Firebase.
4. Gemini handles tasks requiring intelligent reasoning.
5. The backend validates the generated information.
6. Relevant data is saved to Firebase.
7. A personalized response is delivered through iMessage.
8. Recipe links open the interactive cooking website.
9. Confirmed cooking completion updates the inventory.

---

## ⚙️ Engineering Decisions

### 1. Hybrid Agentic AI Architecture

Rather than using an LLM for every operation, Nomi
separates intelligent reasoning from deterministic
backend operations.

| Task | Processing Method |
| --- | --- |
| Receipt recognition | Gemini |
| Ingredient image recognition | Gemini |
| Natural language understanding | Gemini |
| Complex recipe generation | Gemini |
| Inventory retrieval | Firebase |
| Quantity calculations | TypeScript |
| Standard responses | Predefined templates |
| Recipe rendering | Next.js |
| Cooking timers | Frontend logic |
| Inventory updates | Backend logic |

This architecture is designed to reduce unnecessary
AI API calls, improve reliability, and minimize
operational expenses.

### 2. Persistent User Memory

Unlike a stateless chatbot, Nomi maintains persistent
user context using Firebase Cloud Firestore.

The backend can retrieve relevant grocery inventories,
preferences, saved recipes, and conversation context
before processing new requests.

### 3. Reusable Recipe Templates

Frequently requested recipes can use standardized
recipe structures rather than generating every
component from scratch.

The backend populates reusable templates with
validated AI-generated information and inventory data.

The objective is to improve response times and
reduce unnecessary token consumption.

### 4. AI Output Validation

Language models can generate convincing responses
that are not supported by actual user information.

Nomi's validation strategy checks recommendations
against confirmed inventory and dietary restrictions.

Ingredient availability is distinguished between:

- Available.
- Insufficient quantity.
- Unknown availability.
- Confirmed missing.
- Optional.

This prevents the agent from blindly assuming
that users own every ingredient required by a recipe.

### 5. Asynchronous Request Management

Users may send multiple messages while the AI
is processing a previous request.

Nomi's request-management design incorporates:

- Per-user processing states.
- Incoming message deduplication.
- Persistent request identifiers.
- Processing acknowledgments.
- Centralized response dispatch.
- Duplicate response prevention.

These safeguards aim to prevent competing recipe
generation requests and unnecessary AI API consumption.

### 6. Inventory Consistency

The messaging agent and cooking website share
the same persistent inventory.

The cooking completion workflow is designed
to prevent:

- Duplicate ingredient deductions.
- Negative inventory quantities.
- Inconsistent user data.
- Duplicate completion notifications.

The intended result is a consistent grocery inventory
regardless of which interface the user interacts with.

---

## 🛠 Technology Stack

| Technology | Purpose |
| --- | --- |
| TypeScript | Type-safe application development |
| Node.js | Backend application logic |
| Next.js | Full-stack web framework |
| Tailwind CSS | Responsive interface styling |
| Framer Motion | Interface animations |
| Google Gemini API | Multimodal AI and reasoning |
| Firebase Firestore | Persistent memory and inventory |
| BlueBubbles | iMessage integration |
| Cloudflare Tunnel | Messaging server connectivity |
| REST APIs | Communication between services |
| Webhooks | Event-driven message processing |
| Web Speech API | Supported browser voice commands |
| Vercel | Web application deployment |
| Git and GitHub | Version control |
| Cursor | AI-assisted development |

---

## 📂 Project Structure

```text
Nomi/
├── app/
├── assets/
├── components/
│   └── doodles/
├── data/
├── lib/
├── messaging/
├── public/
├── scripts/
├── .env.example
├── .firebaserc
├── .gitignore
├── firebase.json
├── firestore.rules
├── next.config.ts
├── package.json
├── railway.toml
├── tsconfig.json
└── README.md
```

### Directory Overview

- `app/` — Next.js pages and API routes.
- `assets/` — Project artwork and branding assets.
- `components/` — Reusable interface components.
- `components/doodles/` — Hand-drawn SVG illustrations.
- `data/` — Application data.
- `lib/` — Shared application logic and integrations.
- `messaging/` — Messaging-related implementation.
- `public/` — Public images and static assets.
- `scripts/` — Development and asset-generation scripts.

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Firebase project
- Google Gemini API access for AI functionality
- macOS and BlueBubbles for iMessage integration

### 1. Clone the Repository

```bash
git clone https://github.com/pairotkijja2006-netizen/Nomi.git
cd Nomi
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

```bash
cp .env.example .env.local
```

Populate the required environment variables using
the existing `.env.example` configuration.

Depending on which functionality is being configured,
credentials may be required for:

- Firebase.
- Google Gemini.
- BlueBubbles.
- SMTP email services.
- Public application URLs.

> [!WARNING]
> Never commit API keys, Firebase service account
> credentials, messaging server passwords, or
> private environment files to GitHub.

### 4. Configure Firebase

Create or connect the appropriate Firebase project
and configure its Firestore database.

Review the included `firestore.rules` file before
deploying security rules.

```bash
npx firebase-tools@latest login
npm run deploy:rules
```

### 5. Start the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 6. Configure iMessage Integration

For messaging functionality:

1. Install BlueBubbles on a compatible Mac.
2. Sign into Messages with an active Apple Account.
3. Configure the BlueBubbles server.
4. Configure secure backend connectivity.
5. Set up the required messaging credentials.
6. Configure incoming message webhooks.

Refer to the official documentation:

[BlueBubbles Documentation](https://docs.bluebubbles.app/)

Running the web application alone does not
automatically start the iMessage agent. Follow
the messaging implementation's configuration
requirements separately.

---

## 📈 Customer Validation

<div align="center">

### 100 Waitlist Sign-ups

Early interest generated through social media
outreach and marketing efforts.

</div>

Customer discovery helped identify three important
motivations:

| Customer Segment | Primary Motivation |
| --- | --- |
| University students | Affordable and convenient meals |
| Busy individuals | Reduced meal planning effort |
| Working professionals | Saving money and simplifying meal prep |

An important takeaway was that users are not
necessarily motivated by food waste alone.

Saving money, reducing stress, and simplifying
daily routines are also significant sources of value.

The 100 registrations represent waitlist sign-ups,
not active or paying customers.

---

## 💰 Proposed Business Model

Nomi follows a trust-first approach.

### Phase 1 — Build Trust

Offer core functionality for free:

- Virtual fridge management.
- Expiration reminders.
- Personalized recipe recommendations.
- Cooking assistance.

### Phase 2 — Monetize Convenience

Introduce optional grocery reordering through
future grocery partner integrations.

The proposed revenue model includes:

- $1.99 transaction fee per order.
- 5% grocery partner commission.

An $80 grocery order would generate approximately
$5.99 in gross revenue under these assumptions.

This is a proposed business model, not an existing
revenue stream or confirmed grocery partnership.

---

## 🚧 Challenges and Learning Outcomes

### iMessage Integration on a Limited Budget

One of the biggest challenges was finding an
affordable method of integrating conversational
AI into iMessage.

I initially explored Twilio and Photon, but their
pricing structures made them less suitable for
the project's limited budget.

After researching and experimenting with different
approaches, I discovered BlueBubbles and explored
a locally hosted messaging infrastructure
connected through Cloudflare Tunnel.

### AI Reliability

Early recipe recommendations occasionally included
ingredients that users did not own or failed to
follow the original recipe request.

This highlighted the importance of persistent
context, structured outputs, ingredient validation,
and clarification questions.

### Performance and Concurrency

Slow recipe generation and duplicate messages
introduced additional engineering challenges.

These motivated the exploration of reusable
templates, asynchronous request management,
per-user processing states, and message deduplication.

### Key Learning Outcomes

Through this project, I developed practical
experience in:

- Agentic AI architecture.
- Multimodal AI integration.
- REST API development.
- Webhook-based communication.
- Prompt engineering.
- Structured AI outputs.
- NoSQL database management.
- Asynchronous programming.
- Concurrency management.
- Persistent memory systems.
- Local server infrastructure.
- Full-stack development.
- AI API cost optimization.
- Product development and customer discovery.

The most valuable lesson was the importance of
adaptability and persistence.

When an initial technical approach became too
expensive or impractical, I continued researching
and experimenting with alternatives.

---

## 🗺 Future Roadmap

### Current Prototype

- [x] Waitlist landing page.
- [x] Firebase waitlist integration.
- [x] Automated welcome emails.
- [x] Initial iMessage integration.
- [x] Virtual fridge prototype.
- [x] Expiration reminder prototype.
- [x] Initial receipt and photo recognition.

### Ongoing Development

- [ ] Improve grocery recognition accuracy.
- [ ] Improve inventory-based recipe validation.
- [ ] Improve guided cooking reliability on mobile.
- [ ] Optimize recipe generation latency.
- [ ] Strengthen duplicate message prevention.
- [ ] Improve automatic inventory synchronization.
- [ ] Expand hands-free cooking support.
- [ ] Improve messaging server availability.

### Future Features

- [ ] Calendar-aware meal planning.
- [ ] Personalized weekly meal schedules.
- [ ] Automatic grocery reordering.
- [ ] Grocery store partnerships.
- [ ] Money-saving analytics.
- [ ] Food waste impact tracking.
- [ ] Cross-platform messaging support.
- [ ] Scalable messaging infrastructure.

---

## 🔒 Privacy and Security

Nomi is designed to handle personal grocery
information and dietary preferences responsibly.

Development priorities include:

- Secure storage of credentials.
- User-specific data isolation.
- Protected recipe access.
- Minimal collection of unnecessary personal data.
- Explicit confirmation before inventory modifications.
- Responsible handling of dietary restrictions.

Nomi is an early-stage prototype and is not a
substitute for professional dietary advice or
established food safety guidance.

---

## 👨‍💻 Author

**Jiratip Pairotkijja**

Business and Computer Science — University of
British Columbia

[![Portfolio](https://img.shields.io/badge/Portfolio-miopai.com-D97706?style=for-the-badge)](https://miopai.com/)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/pairotkijja2006-netizen)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/jiratip-pairotkijja-b94a242b1/)

---

## 🙏 Acknowledgments

- UBC BizTech KickStart 2026
- Team K16Z
- Google Gemini
- Firebase
- BlueBubbles open-source community
- Everyone who provided feedback and joined
  the Nomi waitlist

---

<div align="center">

<img src="public/nomi-mascot.png" width="100" alt="Nomi">

### Help us make every fridge count.

**Less waste. More taste. One text at a time.**

⭐ Star this repository if you like the project!

</div>
