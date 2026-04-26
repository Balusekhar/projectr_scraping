export interface AshbyJobBoardResponse {
    jobs: AshbyJob[];
  }
  
  export interface AshbyJob {
    id: string;
    title: string;
    department: string;
    team: string;
    employmentType: string;
    location: string;
    secondaryLocations: SecondaryLocation[];
    publishedAt: string;
    isListed: boolean;
    isRemote: boolean | null;
    workplaceType: string | null;
    address: Address | null;
    jobUrl: string;
    applyUrl: string;
    descriptionHtml: string;
    descriptionPlain: string;
  }
  
  export interface SecondaryLocation {
    location: string;
    address: Address | null;
  }
  
  export interface Address {
    postalAddress: PostalAddress;
  }
  
  export interface PostalAddress {
    addressCountry: string;
  }
  