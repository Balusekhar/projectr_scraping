export interface LeverPosting {
    additionalPlain: string;
    additional: string;
    categories: {
      commitment?: string;
      department?: string;
      location?: string;
      team?: string;
      allLocations?: string[];
    };
    createdAt: number;
    descriptionPlain: string;
    description: string;
    id: string;
    lists: LeverPostingListItem[];
    text: string;
    country?: string;
    workplaceType?: "onsite" | "remote" | "hybrid" | string;
    opening?: string;
    openingPlain?: string;
    descriptionBody?: string;
    descriptionBodyPlain?: string;
    hostedUrl?: string;
    applyUrl?: string;
    salaryRange?: {
      min?: number;
      max?: number;
      currency?: string;
      interval?: string;
    };
    salaryDescription?: string;
    salaryDescriptionPlain?: string;
  }
  
  export interface LeverPostingListItem {
    text: string;
    content: string;
  }
  
  export type LeverPostingsResponse = LeverPosting[];
  