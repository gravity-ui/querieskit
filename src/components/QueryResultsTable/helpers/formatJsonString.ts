export function formatJsonString(value: string) {
    try {
        JSON.parse(value);
    } catch {
        return undefined;
    }

    // Reindent the original tokens. Reserializing the parsed value rounds large numbers
    // and may reorder keys or drop duplicate fields.
    let depth = 0;
    const newline = () => '\n' + '  '.repeat(Math.min(depth, 32));

    return value.replace(/"(?:\\.|[^"\\])*"|\{\s*\}|\[\s*\]|\s+|[{}[\],:]/g, (token) => {
        switch (token[0]) {
            case '"':
                return token;
            case '{':
            case '[':
                if (token.length > 1) {
                    return token[0] + token[token.length - 1];
                }
                depth++;
                return token + newline();
            case '}':
            case ']':
                depth--;
                return newline() + token;
            case ',':
                return token + newline();
            case ':':
                return ': ';
            default:
                return '';
        }
    });
}
