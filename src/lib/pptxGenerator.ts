import pptxgen from "pptxgenjs";
import { PresentationData } from "./gemini";

export const createPPTX = (data: PresentationData) => {
  const pres = new pptxgen();
  const style = data.style;

  // Default styles if no profile exists
  const primaryColor = style?.themeColors[0] || "0088CC";
  const textColor = "363636";
  const fontFace = style?.fonts[0] || "Arial";
  
  const titleLayout = style?.layouts.titlePos || { x: 1, y: 2, w: 8, h: 1.5 };
  const bodyLayout = style?.layouts.bodyPos || { x: 0.5, y: 1.5, w: 9, h: 4 };

  // Title Slide
  const titleSlide = pres.addSlide();
  titleSlide.addText(data.title, {
    x: titleLayout.x,
    y: titleLayout.y,
    w: titleLayout.w,
    h: titleLayout.h,
    fontSize: 44,
    bold: true,
    color: primaryColor,
    fontFace: fontFace,
    align: "center",
  });

  // Content Slides
  data.slides.forEach((slideData) => {
    const slide = pres.addSlide();
    
    // Slide Title
    slide.addText(slideData.title, {
      x: 0.5,
      y: 0.5,
      w: "90%",
      h: 1,
      fontSize: 32,
      bold: true,
      color: primaryColor,
      fontFace: fontFace,
    });

    // Slide Content
    slide.addText(slideData.content.join("\n"), {
      x: bodyLayout.x,
      y: bodyLayout.y,
      w: bodyLayout.w,
      h: bodyLayout.h,
      fontSize: 18,
      color: textColor,
      fontFace: fontFace,
      bullet: true,
      valign: "top",
    });
  });

  pres.writeFile({ fileName: `${data.title.replace(/\s+/g, "_")}.pptx` });
};
