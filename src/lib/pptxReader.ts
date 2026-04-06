import JSZip from "jszip";

export interface StyleProfile {
  themeColors: string[];
  fonts: string[];
  layouts: {
    titlePos: { x: number; y: number; w: number; h: number };
    bodyPos: { x: number; y: number; w: number; h: number };
  };
}

export interface PPTElement {
  text: string;
  style: StyleProfile;
  rawContent: string; // Full extracted text for AI analysis
}

const emuToInches = (emu: string | null) => {
  if (!emu) return 0;
  return parseInt(emu) / 914400;
};

export const extractPPTData = async (file: File): Promise<PPTElement> => {
  const zip = await JSZip.loadAsync(file);
  const profile: StyleProfile = {
    themeColors: [],
    fonts: [],
    layouts: {
      titlePos: { x: 1, y: 0.5, w: 8, h: 1 },
      bodyPos: { x: 1, y: 2, w: 8, h: 4 }
    }
  };

  // 1. Extract Style (Theme & Layout)
  const themeContent = await zip.file("ppt/theme/theme1.xml")?.async("text");
  if (themeContent) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(themeContent, "text/xml");
    
    // Colors
    const clrNodes = xmlDoc.getElementsByTagName("a:srgbClr");
    for (let i = 0; i < clrNodes.length; i++) {
      const val = clrNodes[i].getAttribute("val");
      if (val && !profile.themeColors.includes(val)) profile.themeColors.push(val);
    }

    // Fonts
    const fontNodes = xmlDoc.getElementsByTagName("a:latin");
    for (let i = 0; i < fontNodes.length; i++) {
      const typeface = fontNodes[i].getAttribute("typeface");
      if (typeface && !profile.fonts.includes(typeface)) profile.fonts.push(typeface);
    }
  }

  // 2. Extract Text Content & Layout from Slides
  let fullText = "";
  const slideFiles = Object.keys(zip.files).filter(path => 
    path.startsWith("ppt/slides/slide") && path.endsWith(".xml")
  ).sort((a, b) => {
    const matchA = a.match(/\d+/);
    const numA = parseInt(matchA ? matchA[0] : "0");
    const matchB = b.match(/\d+/);
    const numB = parseInt(matchB ? matchB[0] : "0");
    return numA - numB;
  });

  for (const slidePath of slideFiles) {
    const content = await zip.file(slidePath)?.async("text");
    if (content) {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(content, "text/xml");
      
      // Text Extraction
      const textNodes = xmlDoc.getElementsByTagName("a:t");
      let slideText = "";
      for (let i = 0; i < textNodes.length; i++) {
        slideText += textNodes[i].textContent + " ";
      }
      fullText += `Slide ${slidePath.match(/\d+/)?.[0]}:\n${slideText}\n\n`;

      // Layout Extraction (from Slide 1 or Title Slide)
      if (slidePath.includes("slide1.xml")) {
        const shapes = xmlDoc.getElementsByTagName("p:sp");
        for (let i = 0; i < shapes.length; i++) {
          const nvSpPr = shapes[i].getElementsByTagName("p:nvSpPr")[0];
          const ph = nvSpPr?.getElementsByTagName("p:ph")[0];
          const type = ph?.getAttribute("type");
          const xfrm = shapes[i].getElementsByTagName("a:xfrm")[0];
          const off = xfrm?.getElementsByTagName("a:off")[0];
          const ext = xfrm?.getElementsByTagName("a:ext")[0];

          if (off && ext) {
            const pos = {
              x: emuToInches(off.getAttribute("x")),
              y: emuToInches(off.getAttribute("y")),
              w: emuToInches(ext.getAttribute("cx")),
              h: emuToInches(ext.getAttribute("cy"))
            };
            if (type === "title" || type === "ctrTitle") profile.layouts.titlePos = pos;
            else if (pos.w > 4 && pos.h > 2) profile.layouts.bodyPos = pos;
          }
        }
      }
    }
  }

  return {
    text: fullText,
    style: profile,
    rawContent: fullText
  };
};
