import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface FeatureCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  buttonText: string;
  onClick: () => void;
  gradient?: string;
  iconColor?: string;
}

export const FeatureCard = ({
  title,
  description,
  icon: Icon,
  buttonText,
  onClick,
  gradient = "bg-gradient-card",
  iconColor = "text-primary"
}: FeatureCardProps) => {
  return (
    <Card className={`${gradient} shadow-soft hover:shadow-elegant transition-all duration-300 transform hover:scale-105 border-0 animate-fade-in`}>
      <CardHeader className="text-center">
        <div className="mx-auto p-3 bg-background rounded-full shadow-soft mb-4">
          <Icon className={`h-8 w-8 ${iconColor}`} />
        </div>
        <CardTitle className="text-lg font-semibold text-foreground">{title}</CardTitle>
        <CardDescription className="text-muted-foreground">{description}</CardDescription>
      </CardHeader>
      <CardContent className="text-center">
        <Button variant="hero" size="lg" onClick={onClick} className="w-full">
          {buttonText}
        </Button>
      </CardContent>
    </Card>
  );
};