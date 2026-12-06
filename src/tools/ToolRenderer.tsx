import React from 'react';
import { ToolItem } from '../data/tools';
import { AiTools } from './AiTools';
import { ImageTools } from './ImageTools';
import { PdfTools } from './PdfTools';
import { TextTools } from './TextTools';
import { DeveloperTools } from './DeveloperTools';
import { CalculatorTools } from './CalculatorTools';
import { SeoTools } from './SeoTools';
import { SocialTools } from './SocialTools';
import { BusinessTools } from './BusinessTools';
import { UtilityTools } from './UtilityTools';

export function ToolRenderer({ tool }: { tool: ToolItem }) {
  if (tool.isCustom || tool.categoryId === 'ai-tools') {
    return <AiTools slug={tool.slug} />;
  }
  switch (tool.categoryId) {
    case 'image-tools':
      return <ImageTools slug={tool.slug} />;
    case 'pdf-tools':
      return <PdfTools slug={tool.slug} />;
    case 'text-tools':
      return <TextTools slug={tool.slug} />;
    case 'developer-tools':
      return <DeveloperTools slug={tool.slug} />;
    case 'calculator-tools':
      return <CalculatorTools slug={tool.slug} />;
    case 'seo-tools':
      return <SeoTools slug={tool.slug} />;
    case 'social-media-tools':
      return <SocialTools slug={tool.slug} />;
    case 'business-tools':
      return <BusinessTools slug={tool.slug} />;
    case 'file-utility-tools':
      return <UtilityTools slug={tool.slug} />;
    default:
      return <AiTools slug={tool.slug} />;
  }
}
