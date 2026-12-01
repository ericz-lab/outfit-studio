import type { GarmentArea } from "./types.ts";

export type PromptInput = {
  hasGarmentRef: boolean;
  prompt: string;
  area: GarmentArea;
  keepBackground: boolean;
};

const AREA_RULES: Record<GarmentArea, string> = {
  full: "Replace the person's full outfit (top, bottom or dress, and matching outerwear/accessories if specified) while keeping footwear natural if visible.",
  top: "Replace ONLY the upper-body garment (shirt, blouse, sweater, t-shirt, or top). Keep the person's existing lower-body clothing (pants, skirt, shorts) and shoes unchanged.",
  bottom: "Replace ONLY the lower-body garment (pants, trousers, jeans, skirt, or shorts). Keep the person's existing upper-body clothing unchanged.",
  outerwear: "Add or replace ONLY the outer layer (jacket, coat, blazer, cardigan, or trench) naturally layered over the person's clothing.",
};

export function buildTryOnPrompt(input: PromptInput): string {
  const lines: string[] = [];

  if (input.hasGarmentRef) {
    lines.push(
      "Virtual outfit try-on photo edit.",
      "Image 1 (img1) is the target person photo.",
      "Image 2 (img2) is the clothing / outfit reference photo.",
      "Dress the person from img1 in the garment / outfit shown in img2, transferring the exact garment design, color, fabric texture, pattern, cut, collar, sleeves, and realistic drape onto the person's body in img1.",
    );
  } else {
    lines.push(
      "Virtual outfit try-on photo edit.",
      "Image 1 (img1) is the target person photo.",
      "Edit img1 so the person wears the new outfit described below, rendered with photorealistic fabric texture, natural folds, and accurate body fit.",
    );
  }

  lines.push(`Garment scope: ${AREA_RULES[input.area]}`);

  if (input.keepBackground) {
    lines.push(
      "Strict preservation: Keep the person's exact face, identity, facial expression, hairstyle, skin tone, body proportions, pose, hand positions, camera framing, lighting direction, and the ENTIRE original background from img1 completely unchanged.",
    );
  } else {
    lines.push(
      "Identity preservation: Keep the person's exact face, identity, facial expression, hairstyle, skin tone, body proportions, and natural pose from img1. You may subtly harmonize the lighting and clean editorial background to complement the new outfit.",
    );
  }

  const trimmed = input.prompt.trim();
  if (trimmed) {
    lines.push(`Styling instructions from user: ${trimmed}`);
  }

  lines.push(
    "Output requirements: Return a single seamless, high-resolution photorealistic photograph of the dressed person. Ensure clean edges around hair, neck, wrists, and waist with realistic shadows and fabric creases. Do not create a collage, side-by-side split, text overlay, or watermark.",
  );

  return lines.join("\n\n");
}
