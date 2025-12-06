"""Example Python file with typed functions for testing FuzzSlicer."""

from typing import List, Dict, Optional, Union


def parse_user_input(data: str, max_length: int = 100) -> str:
    """Parse and validate user input string."""
    if len(data) > max_length:
        raise ValueError(f"Input too long: {len(data)} > {max_length}")
    
    # Remove dangerous characters
    cleaned = data.replace("<", "").replace(">", "")
    return cleaned.strip()


def calculate_statistics(numbers: List[float], include_median: bool = True) -> Dict[str, float]:
    """Calculate basic statistics for a list of numbers."""
    if not numbers:
        raise ValueError("Cannot calculate statistics for empty list")
    
    result = {
        "sum": sum(numbers),
        "mean": sum(numbers) / len(numbers),
        "min": min(numbers),
        "max": max(numbers),
    }
    
    if include_median:
        sorted_nums = sorted(numbers)
        mid = len(sorted_nums) // 2
        if len(sorted_nums) % 2 == 0:
            result["median"] = (sorted_nums[mid - 1] + sorted_nums[mid]) / 2
        else:
            result["median"] = sorted_nums[mid]
    
    return result


def process_config(
    config: Dict[str, str],
    required_keys: List[str],
    default_value: Optional[str] = None
) -> Dict[str, str]:
    """Process a configuration dictionary, ensuring required keys exist."""
    result = dict(config)
    
    for key in required_keys:
        if key not in result:
            if default_value is not None:
                result[key] = default_value
            else:
                raise KeyError(f"Missing required key: {key}")
    
    return result


def divide_numbers(a: int, b: int) -> float:
    """Divide two numbers. Good candidate for fuzzing - can find division by zero!"""
    return a / b


class DataProcessor:
    """Example class with typed methods."""
    
    def __init__(self, name: str):
        self.name = name
        self.data: List[int] = []
    
    def add_item(self, item: int) -> None:
        """Add an item to the data list."""
        self.data.append(item)
    
    def get_average(self) -> float:
        """Calculate the average of stored data."""
        if not self.data:
            raise ValueError("No data to average")
        return sum(self.data) / len(self.data)
    
    def find_item(self, target: int) -> Optional[int]:
        """Find the index of an item, or None if not found."""
        try:
            return self.data.index(target)
        except ValueError:
            return None
