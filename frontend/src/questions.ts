export const bank = [
  [
    "Backend Engineer",
    "How would you speed up a slow database query?",
    "How does a database index work?",
    "How would you migrate a large database without downtime?",
  ],
  [
    "Frontend Engineer",
    "How would you improve a slow React page?",
    "What makes a form accessible?",
    "How would you keep a collaborative editor responsive offline?",
  ],
  [
    "Full Stack Engineer",
    "How would you implement infinite scrolling?",
    "How does a browser request reach a server?",
    "How would you prevent duplicate orders during retries?",
  ],
  [
    "Data Engineer",
    "How would you detect missing records in a pipeline?",
    "What is the difference between a left join and an inner join?",
    "How would you handle late events in a streaming pipeline?",
  ],
  [
    "DevOps Engineer",
    "How would you roll back a failed deployment?",
    "What is a container image?",
    "How would you recover a service after a regional outage?",
  ],
];
export const levels = ["easy", "medium", "hard"];
export function questions(role: string, difficulty: string) {
  const index = [2, 1, 3][levels.indexOf(difficulty)] ?? 1;
  const matched = bank.find(
    (row) => row[0].toLowerCase() === role.trim().toLowerCase(),
  );
  return matched
    ? [matched[index], ...matched.slice(1).filter((q) => q !== matched[index])]
    : [
        "What is a common challenge for a " +
          role +
          " and how would you handle it?",
        "Describe a technical decision you made and the trade-offs you considered.",
        "Tell me about a time you resolved a disagreement on your team.",
      ];
}
