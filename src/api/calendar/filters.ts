export const FILTERS: Record<string, FilterFn> = {
  soccer: (e) => !/practice|optional|tbd|cancelled/i.test(e.summary ?? ''),
  hoa: (e) => {
    const isWednesday = new Date(e.start).getDay() === 3;
    return isWednesday && /keyword/i.test(e.summary ?? '');
  },
};
