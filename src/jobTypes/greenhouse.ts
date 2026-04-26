export interface GreenhouseJobsResponse {
    jobs: GreenhouseJob[];
  }
  
  export interface GreenhouseJob {
    absolute_url: string;
    data_compliance: DataCompliance[];
    internal_job_id: number;
    location: {
      name: string;
    };
    metadata: MetadataItem[];
    id: number;
    updated_at: string;
    requisition_id: string;
    title: string;
    company_name: string;
    first_published: string;
    language: string;
  }
  
  export interface DataCompliance {
    type: string;
    requires_consent: boolean;
    requires_processing_consent: boolean;
    requires_retention_consent: boolean;
    retention_period: number | null;
    demographic_data_consent_applies: boolean;
  }
  
  export interface MetadataItem {
    id: number;
    name: string;
    value: string;
    value_type: string;
  }


// Spaces → removed (not hyphenated)
// &, ., commas → removed
// "Inc.", "LLC", "Co." → usually dropped
// Numbers → kept as-is
  