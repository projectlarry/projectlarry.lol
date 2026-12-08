// "New" tags are saved as { projectId: time it was tagged } and expire on their own.
const NEW_FOR_MS = 3 * 24 * 60 * 60 * 1000;

export const newTimeLeft = (taggedAt) => Math.max(0, Date.parse(taggedAt) + NEW_FOR_MS - Date.now()) || 0;
