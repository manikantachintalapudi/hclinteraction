import { createSlice } from '@reduxjs/toolkit';

const interactionSlice = createSlice({
    name: 'interaction',
    initialState: {
        form: {
            hcp_id: '',
            topic: '',
            summary: '',
            sentiment: 'Neutral',
            key_takeaways: '',
            next_steps: '',
            type: 'Face-to-Face',
        },
        hcps: [],
        loading: false,
    },
    reducers: {
        setFormField: (state, action) => {
            state.form[action.payload.field] = action.payload.value;
        },
        setHcps: (state, action) => {
            state.hcps = action.payload;
        },
        resetForm: (state) => {
            state.form = {
                hcp_id: '',
                topic: '',
                summary: '',
                sentiment: 'Neutral',
                key_takeaways: '',
                next_steps: '',
                type: 'Face-to-Face',
            };
        },
    },
});

export const { setFormField, setHcps, resetForm } = interactionSlice.actions;
export default interactionSlice.reducer;
