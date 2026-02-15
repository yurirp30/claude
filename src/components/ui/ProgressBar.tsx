interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
  className?: string;
}

export function ProgressBar({
  currentStep,
  totalSteps,
  labels,
  className = "",
}: ProgressBarProps) {
  return (
    <div className={`w-full ${className}`}>
      {/* Step indicator text */}
      <p className="text-sm text-gray-500 mb-3 text-center">
        Passo <span className="font-semibold text-gray-700">{currentStep}</span>{" "}
        de <span className="font-semibold text-gray-700">{totalSteps}</span>
      </p>

      {/* Steps */}
      <div className="flex items-center justify-center gap-0">
        {Array.from({ length: totalSteps }, (_, i) => {
          const step = i + 1;
          const isCompleted = step < currentStep;
          const isCurrent = step === currentStep;

          return (
            <div key={step} className="flex items-center">
              {/* Circle */}
              <div
                className={`
                  flex items-center justify-center
                  w-8 h-8 rounded-full text-sm font-medium
                  transition-all duration-300
                  ${
                    isCompleted
                      ? "bg-blue-600 text-white"
                      : isCurrent
                        ? "bg-blue-600 text-white ring-4 ring-blue-100"
                        : "bg-gray-200 text-gray-500"
                  }
                `}
              >
                {isCompleted ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  step
                )}
              </div>

              {/* Connector line */}
              {step < totalSteps && (
                <div
                  className={`
                    w-10 h-0.5 transition-colors duration-300
                    ${step < currentStep ? "bg-blue-600" : "bg-gray-200"}
                  `}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Labels */}
      {labels && labels.length === totalSteps && (
        <div className="flex justify-between mt-2">
          {labels.map((label, i) => (
            <span
              key={i}
              className={`text-xs text-center flex-1 ${
                i + 1 <= currentStep ? "text-blue-600 font-medium" : "text-gray-400"
              }`}
            >
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
