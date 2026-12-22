/** Green for a gain, red for a loss. Less than a cent counts as no change. */
export const toneOf = (value: number) => (value >= 0.005 ? "text-up" : value <= -0.005 ? "text-down" : "text-dim");
