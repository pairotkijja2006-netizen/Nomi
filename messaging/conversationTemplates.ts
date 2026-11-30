/** Fixed iMessage copy. Edit the wording here. The agent fills {{placeholders}}. */
export const templates = {
  welcome: `Hiii! I'm Nomi, your little kitchen companion! 🍳 I'm here to help you waste less food, save money, and figure out what to cook.

Before we get started, can I ask you a few quick questions? I'll remember your answers to personalize your experience!`,
  returning: "Hey{{name}}! Want to cook something, or should we look at what's in the fridge?",
  onboarding: {
    preferredName: "What should I call you? :)",
    householdSize: "Nice to meet you, {{name}}! Do you usually cook just for yourself or for other people too?",
    allergies: "Do you have any food allergies or intolerances I should know about? I want to make sure my recipes are suitable for you!",
    dietaryRestrictions: "Do you follow any particular diet, like vegetarian, vegan, halal, or something else?",
    foodPreferences: "What kinds of food do you love? And are there any ingredients you absolutely dislike?",
    skillLevel: "How comfortable are you in the kitchen? Complete beginner, pretty decent, or secretly a master chef? 👀",
    equipment: "What cooking equipment do you have? A stove, microwave, oven, rice cooker, air fryer, or anything else?",
    cookingDuration: "How much time do you usually like spending on cooking? Around 15 minutes, 30 minutes, or longer?",
    goals: `What would you like me to help you with most?

1. Save money
2. Reduce food waste
3. Eat healthier
4. Learn how to cook
5. All of the above`,
    notificationConsent: "Would you like me to text you when your groceries need to be used soon? I'll try my best not to be annoying!",
    timezone: "What city or timezone are you in? This helps me send reminders at the right time.",
  },
  completion: `Yay, we're all set, {{name}}! 💛

Send me a picture of your latest grocery receipt or tell me what's currently in your fridge, and let's make something yummy!`,
  declined: "No worries! You can still text me a receipt or what's in the fridge whenever you want.",
  paused: "No rush. Text me when you want to pick this back up.",
  skipped: "Skipped. We can fill that in later.",
  clarify: "I want to get that right. {{question}}",
  help: "I can remember groceries, read a receipt, suggest what to cook, and walk you through a recipe one step at a time. During setup, you can also say skip.",
  thanks: "Anytime!",
  farewell: "Talk soon{{name}}. I'll be here when you're hungry.",
  error: "I hit a snag and couldn't think that through. Send it once more?",
  snag: "Something went wrong on my side. Try that once more?",
  voiceFailed: "I couldn't hear that voice note. Want to type it instead?",
  photoTooBig: "That photo is a bit too big for me. Can you send a smaller one?",
  groceryFound: `Ooo, grocery day! Here's what I found:

{{list}}

{{unsure}}Is there anything you'd like to correct before I save everything?`,
  receiptPrompt: `Here's what I found on the receipt:
{{items}}

Reply yes to save them, or no to toss the read.`,
  receiptDuplicate: "I already saved that receipt, so I left the fridge as it is.",
  receiptUnreadable: "I couldn't read that photo. A clearer shot of the receipt would help.",
  receiptEmpty: "I didn't spot any groceries on that photo.",
  inventoryAdded: "Added {{quantity}} {{unit}} of {{ingredient}} to your fridge! 🛒",
  inventoryRemoved: "All done! I've removed {{ingredient}} from your fridge.",
  inventoryUpdated: "Updated! You have {{remainingQuantity}} {{unit}} of {{ingredient}} left.",
  inventoryEmpty: "Your fridge looks empty on my side. Tell me what you bought, or send a receipt.",
  inventoryList: "Here's what I have saved:\n{{items}}",
  reminderSet: "Gotcha! I'll remind you at {{reminderTime}}. ⏰",
  remindersOff: "Okay, I'll stop the grocery nudges.",
  preferencesSaved: "I'll keep that in mind for next time! 💛",
  receiptSaved: "Yay! I've added {{itemCount}} ingredients to your fridge.",
  receiptDiscarded: "Got it, I didn't save that receipt.",
  cookingStep: "Step {{stepNumber}} of {{totalSteps}}: {{step}}",
  cookingDoneAsk: "Chef {{name}}, you did it! 🎉 How much of each ingredient did you end up using?",
  cookingNone: "We're not in the middle of a recipe. Tell me what you want to cook and I'll start one.",
  recipeProcessing: "Give me a sec! I'm preparing your recipe 🍳",
  recipeBusy: "Sorry! I'm still thinking about your first message. Let me finish, then send me your next request! 💛",
  recipeCompleted: `Yay! I've prepared your {{recipeName}}!

⏱️ {{totalCookingTime}} minutes
🍽️ {{servings}} serving(s)
🥕 {{ingredientSummary}}

View Recipe:
{{viewRecipeUrl}}

Guided Cooking:
{{guidedCookingUrl}}

Happy cooking! 💛`,
  recipeMissing: "I can help you make {{recipeName}}! Do you have {{missingIngredients}}? I couldn't find them in your fridge.",
  recipeFailed: "Oops! Something went wrong while preparing your recipe. Could you try asking me again?",
  recipeCancelled: "All good! I've cancelled that recipe.",
  recipeFridgeEmpty: "Your fridge is empty on my side. Send a receipt or tell me what you have, and I'll update the list.",
  cookComplete: `Yayyy! Chef {{name}}, you did it! 🎉

I hope you enjoyed your {{recipeName}}!

Here's what you used:
{{consumedIngredients}}

🧊 Your updated fridge:
{{remainingInventory}}

I've updated everything for you. Happy cooking! 💛`,
} as const;

export type QuestionId = keyof typeof templates.onboarding;
