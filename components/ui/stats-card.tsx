interface StatsCardProps {
    label: string;
    value: number | string;
    color?: "blue" | "gray" | "yellow" | "green" | "red" | "orange" | "purple";
    icon?: React.ReactNode;
    description?: string;
}

const colorClasses = {
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    gray: "bg-gray-50 text-gray-700 border-gray-100",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-100",
    green: "bg-green-50 text-green-700 border-green-100",
    red: "bg-red-50 text-red-700 border-red-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
};

const valueColor = {
    blue: "text-blue-600",
    gray: "text-gray-600",
    yellow: "text-yellow-600",
    green: "text-green-600",
    red: "text-red-600",
    orange: "text-orange-600",
    purple: "text-purple-600",
};

export function StatsCard({
    label,
    value,
    color = "blue",
    icon,
    description,
}: StatsCardProps) {
    return (
        <div className={`rounded-xl border p-3.5 transition-all duration-200 hover:shadow-sm ${colorClasses[color]} flex flex-col justify-center`}>
            <div className="flex items-start justify-between gap-1 mb-1.5">
                <span className="text-xs font-semibold opacity-80 leading-tight">{label}</span>
                {icon && <span className="opacity-60">{icon}</span>}
            </div>
            <div className={`text-2xl font-bold ${valueColor[color]} leading-none`}>{value}</div>
            {description && <p className="text-[10px] opacity-70 mt-1 leading-tight truncate" title={description}>{description}</p>}
        </div>
    );
}
