import React from 'react';
import { open } from '@tauri-apps/api/dialog';

const readFileContents = async () => {
    try {
        const selectedPath = await open({
            multiple: false,
            title: "Open Text File",
        });
        console.log(selectedPath);

    } catch (err) {
        console.log(err);
    }
};

export default function TestFile():JSX.Element {

    return (
        <>
            <button onClick={readFileContents}>Open File Explorer</button>
        </>
    )
}