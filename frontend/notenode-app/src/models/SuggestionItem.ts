
export interface SuggestionItem {
    label: string;
    type: string;
    [key: string]: any; // To accommodate any additional properties you might need
    item: any; // Item in the tree, or the note or whatever is needed see type also
    loaded: boolean;
  }
