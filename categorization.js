const keywordMap = {
    Food: ['pizza', 'burger', 'coffee', 'lunch', 'dinner', 'restaurant'],
    Transportation: ['gas', 'uber', 'taxi', 'bus', 'train', 'car'],
    Entertainment: ['movie', 'concert', 'game', 'party'],
    Miscellaneous: [] // Default
};

function categorizeExpense(description) {
    const lowerDesc = description.toLowerCase();
    for (const [category, keywords] of Object.entries(keywordMap)) {
        if (keywords.some(keyword => lowerDesc.includes(keyword))) {
            return category;
        }
    }
    return 'Miscellaneous';
}