
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const {
      budget,
      members,
      days,
      startingPoint,
      destination,
      tourismType,
      interests
    } = req.body || {};

    if (
      !Number.isFinite(Number(budget)) ||
      Number(budget) <= 0 ||
      !Number.isInteger(Number(members)) ||
      Number(members) < 1 ||
      !Number.isInteger(Number(days)) ||
      Number(days) < 1
    ) {
      return res.status(400).json({
        error: "Please enter valid travel details."
      });
    }

    
const prompt = `
You are TravelMate AI, an intelligent tourism
recommendation system designed for Indian travellers.

USER DETAILS:
Total group budget: ₹${budget}
Number of members: ${members}
Trip duration: ${days} days
Starting location: ${startingPoint || "Not specified"}
Preferred destination: ${destination || "Recommend destinations"}
Tourism preference: ${tourismType || "Any"}
Additional interests: ${interests || "General sightseeing"}

YOUR TASK:
Create a personalised, realistic and affordable travel
plan based on the information provided.

FOLLOW THIS EXACT FORMAT:

# Your Recommended Destination

Explain the destination and why it suits the user.

# Why Choose This Destination?

Give at least 3 reasons.

# Day-by-Day Travel Itinerary

For every day, include:

## Day 1 - Destination/Activity

- Morning:
- Afternoon:
- Evening:
- Food recommendations:

Repeat for every requested day.

# Tourist Attractions

Recommend important places and briefly explain
what visitors can experience there.

# Budget Breakdown

Separate the estimated costs into:

- Transportation:
- Accommodation:
- Food:
- Entry tickets:
- Other expenses:
- Total estimated cost:
- Approximate cost per person:

# Travel Tips

Give at least 5 practical tips.

# Why TravelMate AI Recommended This Plan

Explain how the recommendation matches the
user's budget, group size and preferences.

IMPORTANT RULES:

1. Treat the entered budget as the total group budget.
2. Keep the estimated total within the budget whenever
   reasonably possible.
3. Never invent live ticket prices or availability.
4. Clearly label all costs as estimates.
5. Suggest affordable alternatives.
6. Consider travel time between locations.
7. Recommend suitable activities for the group.
8. Do not repeat the same attractions unnecessarily.
9. If the budget is insufficient, explain why.
10. Use simple, natural and understandable English.
11. Use Indian Rupees throughout.
12. Never claim to have checked live bookings or prices.
Present the budget in a clear table.
Show the estimated expense for each category.
Clearly distinguish group expenses from per-person expenses.
Make sure the total is mathematically consistent.

Return clean Markdown with headings and bullet points.
`;


    const model = "gemini-3.5-flash-lite";

    
const requestBody = {
  contents: [
    {
      parts: [{ text: prompt }]
    }
  ],
  generationConfig: {
    temperature: 0.7,
    maxOutputTokens: 3000
  }
};


let response;

for (let attempt = 0; attempt < 4; attempt++) {
  response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY
      },
      body: JSON.stringify(requestBody)
    }
  );

  if (response.status !== 503) {
    break;
  }

  if (attempt < 3) {
    const delay = 1000 * Math.pow(2, attempt);
    const jitter = Math.random() * 500;

    await new Promise(resolve =>
      setTimeout(resolve, delay + jitter)
    );
  }
}

const data = await response.json();



    if (!response.ok) {
  console.error("Gemini error:", data);

  if (response.status === 503) {
    return res.status(503).json({
      error: "Our AI service is currently busy. Please try again in a minute."
    });
  }

  return res.status(502).json({
    error: "Unable to generate your travel plan. Please try again."
  });
}

    const result = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!result) {
      return res.status(502).json({
        error: "No travel plan was generated."
      });
    }

    return res.status(200).json({ result });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Something went wrong."
    });
  }
}
