import { type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
declare function Empty({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element;
declare function EmptyHeader({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element;
declare const emptyMediaVariants: (props?: ({
    variant?: "icon" | "default" | null | undefined;
} & import("class-variance-authority/types").ClassProp) | undefined) => string;
declare function EmptyMedia({ className, variant, ...props }: React.ComponentProps<'div'> & VariantProps<typeof emptyMediaVariants>): React.JSX.Element;
declare function EmptyTitle({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element;
declare function EmptyDescription({ className, ...props }: React.ComponentProps<'p'>): React.JSX.Element;
declare function EmptyContent({ className, ...props }: React.ComponentProps<'div'>): React.JSX.Element;
export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia };
