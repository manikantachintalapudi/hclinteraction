import { createSlice } from '@reduxjs/toolkit';

const chatSlice = createSlice({
    name: 'chat',
    initialState: {
        messages: [
            { role: 'assistant', content: 'Hello! I am your AI CRM Assistant. How can I help you log or manage your interactions today?' }
        ],
        isTyping: false,
    },
    reducers: {
        addMessage: (state, action) => {
            state.messages.push(action.payload);
        },
        setTyping: (state, action) => {
            state.isTyping = action.payload;
        },
    },
});

export const { addMessage, setTyping } = chatSlice.actions;
export default chatSlice.reducer;
