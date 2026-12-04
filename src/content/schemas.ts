import { z } from 'zod';
export const schemas = {
  pages: {
    home: z.object({
      "hero": z.object({
        "headline": z.string(),
        "subheadline": z.string(),
        "description": z.string(),
        "cta": z.string(),
        "ctaSecondary": z.string()
      }),
      "categoriesTitle": z.string(),
      "categoriesSubtitle": z.string(),
      "categories": z.array(z.object({
        "id": z.string(),
        "title": z.string(),
        "badge": z.string(),
        "description": z.string(),
        "specs": z.array(z.string()),
        "cta": z.string(),
        "imageSlot": z.string()
      })),
      "howItWorks": z.object({
        "title": z.string(),
        "subtitle": z.string(),
        "steps": z.array(z.object({
          "id": z.string(),
          "number": z.string(),
          "title": z.string(),
          "description": z.string()
        }))
      }),
      "advantages": z.object({
        "title": z.string(),
        "items": z.array(z.object({
          "id": z.string(),
          "stat": z.string(),
          "label": z.string(),
          "description": z.string()
        }))
      }),
      "brands": z.object({
        "title": z.string(),
        "items": z.array(z.object({
          "id": z.string(),
          "name": z.string()
        }))
      }),
      "cta": z.object({
        "title": z.string(),
        "description": z.string(),
        "email": z.string(),
        "button": z.string()
      })
    }),
    nosotros: z.object({
      "hero": z.object({
        "title": z.string(),
        "subtitle": z.string()
      }),
      "story": z.object({
        "title": z.string(),
        "paragraphs": z.array(z.object({
          "id": z.string(),
          "text": z.string()
        }))
      }),
      "values": z.object({
        "title": z.string(),
        "items": z.array(z.object({
          "id": z.string(),
          "icon": z.string(),
          "title": z.string(),
          "description": z.string()
        }))
      }),
      "process": z.object({
        "title": z.string(),
        "steps": z.array(z.object({
          "id": z.string(),
          "number": z.string(),
          "title": z.string(),
          "description": z.string()
        }))
      }),
      "contact": z.object({
        "title": z.string(),
        "description": z.string(),
        "button": z.string()
      })
    }),
    contacto: z.object({
      "MARCAS": z.array(z.string()),
      "TIPOS_PIEZA": z.array(z.string())
    })
  }
};
export type Schemas = typeof schemas;