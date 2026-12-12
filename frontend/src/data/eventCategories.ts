export const eventCategories = [
  { label: "Live music", value: "concert" },
  { label: "Theatre", value: "theatre" },
  { label: "Sport", value: "sports" },
  { label: "Ideas & culture", value: "conference" },
] as const;

export type EventCategory = (typeof eventCategories)[number]["value"];
