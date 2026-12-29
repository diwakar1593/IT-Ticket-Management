
import type { ReactNode } from "react";

interface PageHeaderProps {
    title: string;
    description?: string;
    icon?: ReactNode;
    actions?: ReactNode;
}

export default function PageHeader({
    title,
    description,
    icon,
    actions,
}: PageHeaderProps) {
    return (
        <section className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
                <div className="flex items-center gap-3">
                    {icon && (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            {icon}
                        </div>
                    )}

                    <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                        {title}
                    </h1>
                </div>

                {description && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {actions}
                </div>
            )}
        </section>
    );
}
